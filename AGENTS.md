# Frontend modularization

Use this structure as the minimum level of separation when building the React frontend.

```text
frontend/
├── src/
│   ├── components/
│   │   ├── Header.jsx
│   │   ├── SymptomSelector.jsx
│   │   ├── PredictionResults.jsx
│   │   └── History.jsx
│   ├── services/
│   │   └── api.js
│   ├── utils/
│   │   └── storage.js
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
└── package.json
```

Keep React startup in `main.jsx` and use `App.jsx` to compose the UI and coordinate shared state. Keep API calls in services and browser persistence in storage utilities. Use `styles.css` for shared styles.

Split features further into focused components, hooks, services, utilities, or component styles as they grow. Preserve the separation above when reorganizing files.
