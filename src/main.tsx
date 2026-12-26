import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { NotConfigured } from "./components/app/SetupProblem";
import { isConfigured } from "./lib/config";
import "@fontsource-variable/inter";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isConfigured ? <App /> : <NotConfigured />}</StrictMode>,
);
