import { getStore } from "@netlify/blobs";
import { criarApi } from "../../lib/api.js";

export default (req) =>
  criarApi(getStore({ name: "votacao", consistency: "strong" }), process.env.ADMIN_PASSWORD)(req);

export const config = { path: "/api/*" };
