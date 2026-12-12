// Menjalankan backend dengan Redis di memori dan "AI" tiruan, untuk mencoba UI tanpa kunci API.
// Soalnya generik (bukan dari model sungguhan) dan data hilang saat server berhenti.
//   npm run dev:fake
import { installFakes } from "../tests/helpers/fakeInfra.js";

process.env.ADMIN_API_KEY ??= "admin-lokal";
installFakes();

const { default: app } = await import("../src/app.js");
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Backend tiruan di http://localhost:${port} (tanpa Redis/AI sungguhan)`));
