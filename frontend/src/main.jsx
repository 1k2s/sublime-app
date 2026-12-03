import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "./app/AppProviders";
import { router } from "./app/router";
import { captureTourStartRequest } from "./app/tour/tourStartRequest";
import "@fontsource/cormorant-garamond/500.css";
import "./index.css";

// O pedido de apresentação pela URL: lido antes do login, que descarta o hash e a busca. A limpeza vai
// pelo router, para a tela e a barra de endereço verem o mesmo endereço
const urlWithoutTourRequest = captureTourStartRequest(window.location);
if (urlWithoutTourRequest) router.navigate(urlWithoutTourRequest, { replace: true });

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>
);
