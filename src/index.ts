import express from "express";

const app = express();
const port = Number(process.env.PORT) || 3000;

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "ecommerce-api" });
});

app.listen(port, () => {
  console.log(`ecommerce-api listening on port ${port}`);
});

export default app;
