console.log("main.tsx basic execution test - step 1");

// Test if basic script execution works
document.body.innerHTML = '<div style="padding: 20px; background: red; color: white; font-size: 24px;">BASIC SCRIPT WORKING!</div>';

console.log("main.tsx basic execution test - step 2");

// Temporarily commenting out all imports to test basic execution
/*
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

console.log("About to render React app");
const rootElement = document.getElementById("root");
console.log("Root element found:", rootElement);

if (rootElement) {
  createRoot(rootElement).render(<App />);
  console.log("React app rendered");
} else {
  console.error("Root element not found!");
}
*/
