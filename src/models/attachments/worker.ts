import { AttachmentsService } from "@/models/attachments/mvc/service";
import { db } from "@/server/db";

export async function runAttachmentWorker() {
  let stopping = false;
  const stop = () => { stopping = true; };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  try {
    while (!stopping) {
      await AttachmentsService.retryCleanup(50);
      if (!stopping) await new Promise((resolve) => setTimeout(resolve, 5_000));
    }
  } finally {
    process.off("SIGTERM", stop);
    process.off("SIGINT", stop);
    await db.$client.end();
  }
}

if (process.argv[1]?.endsWith("/attachments/worker.ts")) {
  await runAttachmentWorker();
}
