# CollierIT.com

Professional portfolio for Andrew Collier, an independent engineer working across live video delivery, network infrastructure, and systems reliability.

- [Selected engineering work](https://collierit.com/#work)
- [HLS Triage Lab](https://collierit.com/lab/)

This static site includes a self-contained browser lab. All lab traces are synthetic; it does not fetch streams or use any production data.

## Develop and test

Serve the repository root with Python 3 (`python -m http.server 8000 --bind 127.0.0.1`), then open `http://127.0.0.1:8000/`. Run the JavaScript tests with Node.js 20 or newer:

```sh
node --test lab/triage.test.mjs
```

Client code, production configuration, and customer records are not part of this repository.
