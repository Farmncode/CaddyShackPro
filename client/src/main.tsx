console.log("Testing React import...");

import React from "react";
import { createRoot } from "react-dom/client";

console.log("React imported successfully");

// Test basic React rendering without App or CSS
const rootElement = document.getElementById("root");
if (rootElement) {
  createRoot(rootElement).render(
    <div style={{ padding: "20px", background: "green", color: "white", fontSize: "24px" }}>
      React is working! ✅
    </div>
  );
  console.log("Basic React rendered");
} else {
  console.error("Root element not found!");
}

// Still commented out App and CSS imports
/*
import App from "./App";
import "./index.css";
*/
