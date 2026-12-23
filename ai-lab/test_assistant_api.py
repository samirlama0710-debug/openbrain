import unittest
from fastapi.testclient import TestClient
import assistant_api

class AdapterTests(unittest.TestCase):
 def setUp(self): self.client=TestClient(assistant_api.app)
 def test_health(self): self.assertEqual(self.client.get("/health").json()["status"],"ok")
 def test_empty_messages_rejected(self):
  self.assertEqual(self.client.post("/v1/chat/completions",json={"messages":[]}).status_code,422)
 def test_invalid_temperature_rejected(self):
  body={"messages":[{"role":"user","content":"hello"}],"temperature":3}
  self.assertEqual(self.client.post("/v1/chat/completions",json=body).status_code,422)
if __name__=="__main__": unittest.main()
