import app from "./src/app.js";
import { env } from "./src/config/env.js";
import { startProductViewCleanup } from "./src/services/product-view-retention.service.js";

startProductViewCleanup();

app.listen(env.port, () => {
  console.log(`Server đang chạy tại http://localhost:${env.port}`);
});
