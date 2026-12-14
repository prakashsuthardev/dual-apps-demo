import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import ClientApp from "./ClientApp.jsx";
import "../index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ClientApp />
    </BrowserRouter>
  </StrictMode>
);
