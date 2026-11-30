'use strict';
(() => {
  const configKeys = { endpoint: 'openbrain.ai.endpoint', model: 'openbrain.ai.model', key: 'openbrain.ai.key' };
  const readConfig = () => ({
    endpoint: sessionStorage.getItem(configKeys.endpoint) || '',
    model: sessionStorage.getItem(configKeys.model) || '',
    key: sessionStorage.getItem(configKeys.key) || ''
  });
  const setStatus = message => { const el = document.getElementById('aistatus'); if (el) el.textContent = message; };
  const populate = () => {
    const endpoint = document.getElementById('aiEndpoint');
    if (!endpoint) return;
    const c = readConfig();
    endpoint.value = c.endpoint;
    document.getElementById('aiModel').value = c.model;
    document.getElementById('aiKey').value = c.key;
    setStatus(c.key && c.endpoint && c.model ? 'AI provider configured for this browser tab. No notes are sent until you consent on a question.' : 'No AI provider configured. Local search remains available.');
  };
  document.addEventListener('click', async event => {
    if (event.target.closest('#organizeinbox')) { await organizeInbox(); }
    if (event.target.closest('#saveai')) {
      const endpoint = document.getElementById('aiEndpoint').value.trim();
      const model = document.getElementById('aiModel').value.trim();
      const key = document.getElementById('aiKey').value.trim();
      try {
        const parsed = new URL(endpoint);
        if (parsed.protocol !== 'https:') throw new Error('Use an HTTPS API endpoint.');
        if (!parsed.pathname.endsWith('/chat/completions')) throw new Error('Endpoint must end in /chat/completions.');
        if (!model || !key) throw new Error('Enter a model ID and API key.');
        sessionStorage.setItem(configKeys.endpoint, parsed.href);
        sessionStorage.setItem(configKeys.model, model);
        sessionStorage.setItem(configKeys.key, key);
        setStatus('Saved for this tab only. Your key is not included in OpenBrain backups.');
        document.getElementById('aiKey').value = '';
      } catch (error) { setStatus(error.message); }
    }
    if (event.target.closest('#testai')) {
      const config = readConfig();
      if (!config.endpoint || !config.model || !config.key) {
        setStatus('Configure and save an HTTPS provider endpoint, model and key first. No request was sent.');
        return;
      }
      const button = document.getElementById('testai');
      button.disabled = true;
      setStatus('Testing provider connection with a note-free prompt…');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(config.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + config.key },
          body: JSON.stringify({ model: config.model, temperature: 0, max_tokens: 20, messages: [{ role: 'user', content: 'Reply with exactly OPENBRAIN_OK.' }] }),
          signal: controller.signal
        });
        if (!response.ok) throw new Error('Provider returned HTTP ' + response.status + '. Check endpoint, key, model and CORS.');
        const data = await response.json();
        const raw = data?.choices?.[0]?.message?.content;
        const answer = Array.isArray(raw) ? raw.map(part => part.text || '').join('') : raw;
        if (typeof answer !== 'string' || !answer.trim()) throw new Error('Provider connected but returned no text.');
        setStatus(answer.trim().includes('OPENBRAIN_OK') ? 'Connection test passed. The provider returned the expected response. No saved notes were sent.' : 'Provider responded, but the test phrase did not match. Check model compatibility. No saved notes were sent.');
      } catch (error) {
        setStatus((error.name === 'AbortError' ? 'Connection test timed out after 15 seconds.' : error.message) + ' No saved notes were sent.');
      } finally {
        clearTimeout(timeout);
        button.disabled = false;
      }
    }
    if (event.target.closest('#recover')) {
      if (!db) { alert('IndexedDB is unavailable in this browser; no recovery snapshots can be read.'); return; }
      try {
        const snapshots = await new Promise((resolve,reject) => {
          const tx = db.transaction('snapshots','readonly'), store = tx.objectStore('snapshots');
          const keys = store.getAllKeys(); keys.onerror = () => reject(keys.error);
          keys.onsuccess = () => { const ordered = keys.result.sort((a,b)=>Number(b)-Number(a)); if (!ordered.length) return resolve(null); const req = store.get(ordered[0]); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); };
        });
        if (!snapshots) { alert('No previous local snapshot is available yet.'); return; }
        if (confirm('Restore the previous saved state? Current notes will be replaced. Export a backup first if you want to keep the current state.')) {
          state = normalizeState(snapshots); save(); await writeQueue; render(); alert('Previous local snapshot restored.');
        }
      } catch (error) { alert('Could not restore snapshot: '+error.message); }
    }
    if (event.target.closest('#clearai')) {
      Object.values(configKeys).forEach(key => sessionStorage.removeItem(key));
      populate();
      setStatus('AI settings cleared from this tab.');
    }
    if (event.target.closest('[data-view="settings"]')) setTimeout(populate, 0);
  });


  const setOrgStatus = message => { const el = document.getElementById('organizeStatus'); if (el) el.textContent = message; };
  const organizeInbox = async () => {
    const config = readConfig();
    if (!config.endpoint || !config.model || !config.key) {
      setOrgStatus('Configure your own AI provider in Privacy & backup first. No notes were sent.');
      return;
    }
    const pending = state.notes.filter(note => note.type === 'inbox');
    if (!pending.length) { setOrgStatus('Your inbox is already empty.'); return; }
    const batch = pending.slice(0, 20);
    if (!confirm('Send ' + batch.length + ' inbox note(s) (title and up to 1,500 characters each) to your configured AI provider for suggested titles, categories and tags? Original note text and sources will be preserved.')) return;
    const allowed = new Set(['note','idea','source','decision','inbox']);
    const payload = batch.map(note => ({id:note.id,title:(note.title||'').slice(0,180),content:(note.body||'').slice(0,1500)}));
    setOrgStatus('Organizing ' + batch.length + ' inbox note(s)…');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    try {
      let response;
      try {
        response = await fetch(config.endpoint, {
          method:'POST',
          headers:{'Content-Type':'application/json','Authorization':'Bearer '+config.key},
          body:JSON.stringify({model:config.model,temperature:0.1,messages:[
            {role:'system',content:'You organize personal knowledge notes. Return ONLY a valid JSON object: {"items":[{"id":"exact input id","title":"concise title","type":"note|idea|source|decision|inbox","tags":["short-tag"]}]}. Include every input id exactly once. Preserve meaning. Never invent facts. Choose source for clipped/reference material, decision for explicit decisions, idea for proposals, note for general knowledge. Use inbox only if unclear. Tags: 1-5 short lowercase strings. Do not return note bodies, summaries, tasks, projects, URLs, or any other fields.'},
            {role:'user',content:JSON.stringify(payload)}
          ]}),
          signal:controller.signal
        });
      } finally { clearTimeout(timeout); }
      if (!response.ok) throw new Error('Provider returned HTTP '+response.status+'. Check provider settings and CORS.');
      const data = await response.json();
      const raw = data?.choices?.[0]?.message?.content;
      const content = Array.isArray(raw) ? raw.map(part => part.text || '').join('\n') : raw;
      if (typeof content !== 'string') throw new Error('Provider returned no text.');
      const parsed = JSON.parse(content.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''));
      if (!Array.isArray(parsed.items)) throw new Error('Provider response did not contain an items array.');
      const allowedIds = new Set(batch.map(note => note.id));
      const updates = new Map();
      parsed.items.forEach(item => {
        if (!item || !allowedIds.has(item.id) || updates.has(item.id)) return;
        const title = typeof item.title === 'string' ? item.title.trim().slice(0,180) : '';
        const tags = Array.isArray(item.tags) ? [...new Set(item.tags.filter(tag => typeof tag === 'string').map(tag => tag.trim().toLowerCase().replace(/[^\p{L}\p{N}-]+/gu,'-').replace(/^-|-$/g,'').slice(0,32)).filter(Boolean))].slice(0,5) : [];
        updates.set(item.id,{title,type:allowed.has(item.type)?item.type:'inbox',tags});
      });
      if (updates.size !== batch.length) throw new Error('The AI response was incomplete or contained invalid note IDs. No notes were changed.');
      updates.forEach((value,id) => {
        const note = state.notes.find(item => item.id === id);
        if (!note) return;
        if (value.title) note.title = value.title;
        note.type = value.type;
        note.tags = value.tags;
        note.updated = new Date().toISOString();
      });
      save();
      render();
      const left = state.notes.filter(note => note.type === 'inbox').length;
      setOrgStatus('Organized ' + updates.size + ' note(s). Original note bodies, sources, project links and creation dates were preserved. ' + left + ' inbox note(s) remain.');
    } catch (error) {
      setOrgStatus((error.name === 'AbortError' ? 'Request timed out.' : error.message) + ' No note changes were applied.');
    }
  };

  const rankNotes = query => {
    const stop = new Set(['what','when','where','which','about','with','from','that','this','have','your','were','does','did','the','and','for','are','was','how','can','could','would','should','into','then','there','their','mine','tell','show']);
    const terms = [...new Set(query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 1 && !stop.has(x)))];
    return state.notes.map(note => {
      const title = (note.title || '').toLowerCase(), body = (note.body || '').toLowerCase(), tags = (note.tags || []).join(' ').toLowerCase();
      let score = 0;
      terms.forEach(term => { if (title.includes(term)) score += 5; if (tags.includes(term)) score += 3; if (body.includes(term)) score += 1; });
      return { note, score };
    }).filter(x => x.score > 0).sort((a,b) => b.score-a.score || (b.note.updated || '').localeCompare(a.note.updated || '')).slice(0,5);
  };
  const renderSources = matches => '<section class="card"><h3>Evidence used</h3><div class="list">' + matches.map((x,i) => '<button type="button" data-id="' + esc(x.note.id) + '">['+(i+1)+'] '+esc(x.note.title)+'</button>').join('') + '</div></section>';
  document.getElementById('main').addEventListener('submit', async event => {
    if (event.target.id !== 'askform') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const query = document.getElementById('question').value.trim();
    const answer = document.getElementById('answer');
    const consent = document.getElementById('aiconsent').checked;
    const matches = rankNotes(query);
    const config = readConfig();
    if (!matches.length) {
      answer.innerHTML = '<div class="empty">I could not find supporting evidence in your saved notes. Try different terms or capture the missing information first.</div>';
      return;
    }
    if (!consent || !config.endpoint || !config.model || !config.key) {
      answer.innerHTML = '<section class="card"><h3>Relevant notes</h3><p class="muted">'+matches.length+' matching source note(s). This is local retrieval; no content was uploaded.'+(consent && !config.key ? ' Configure your own provider in Privacy & backup to generate an answer.' : '')+'</p></section>' + matches.map(x => card(x.note)).join('');
      return;
    }
    answer.innerHTML = '<div class="card" role="status">Generating a source-grounded answer… Only the matching excerpts shown below are being sent to your configured provider.</div>' + renderSources(matches);
    const evidence = matches.map((x,i) => ({source:'['+(i+1)+'] '+x.note.title, category:x.note.type || 'note', tags:x.note.tags || [], content:(x.note.body || '').slice(0,5000)}));
    const system = 'You are OpenBrain, a careful personal knowledge assistant. Answer the user using only the supplied source excerpts. Cite claims with source numbers like [1]. If the evidence is insufficient, say so clearly. Never invent facts, dates, decisions, or tasks. Distinguish inference from explicit notes. Keep the answer concise and actionable.';
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      let response;
      try {
        response = await fetch(config.endpoint, {
          method:'POST',
          headers:{'Content-Type':'application/json','Authorization':'Bearer '+config.key},
          body:JSON.stringify({model:config.model,temperature:0.2,messages:[{role:'system',content:system},{role:'user',content:'Question: '+query+'\n\nSaved knowledge excerpts:\n'+JSON.stringify(evidence)}]}),
          signal:controller.signal
        });
      } finally { clearTimeout(timeout); }
      if (!response.ok) throw new Error('Provider returned HTTP '+response.status+'. Check endpoint, model, key and provider CORS support.');
      const data = await response.json();
      const raw = data?.choices?.[0]?.message?.content;
      const text = Array.isArray(raw) ? raw.map(part => part.text || '').join('\n') : raw;
      if (typeof text !== 'string' || !text.trim()) throw new Error('The provider returned no text answer.');
      answer.innerHTML = '<section class="card"><h3>Answer</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(text.trim())+'</p><p class="muted">Generated from '+matches.length+' matching note excerpts. Verify the linked originals below.</p></section>' + renderSources(matches);
    } catch (error) {
      answer.innerHTML = '<section class="card"><h3>AI request failed</h3><p>'+esc(error.name === 'AbortError' ? 'The request timed out after 45 seconds.' : error.message)+'</p><p class="muted">Your local notes were not changed. You can still use local retrieval below.</p></section>' + matches.map(x => card(x.note)).join('');
    }
  }, true);
})();