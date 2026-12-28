import { analyze } from "../projects/incident-atlas/engine.mjs";
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  try {
    if (JSON.stringify(req.body).length > 100000)
      return res.status(413).json({ error: "Payload too large" });
    return res.status(200).json(analyze(req.body));
  } catch {
    return res
      .status(400)
      .json({ error: "Invalid input. Check the fixture schema." });
  }
}
