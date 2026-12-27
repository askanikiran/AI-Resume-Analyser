import { execFile } from "node:child_process";
import path from "node:path";
import { AppError } from "../middleware/errorHandler";

export function exportDraft(file: Express.Multer.File, original:string, text:string) {
  return new Promise<Buffer>((resolve,reject)=>{
    const proc=execFile(process.env.PYTHON_BIN || (process.platform==="win32"?"python":"python3"),
      [path.resolve(__dirname,"../../scripts/export.py")],
      {encoding:"buffer",timeout:20000,maxBuffer:12*1024*1024,windowsHide:true},
      (err,out,stderr)=>{
        if(!err && out.length) return resolve(out);
        const missing=err?.code==="ENOENT" || stderr.toString().includes("ModuleNotFoundError");
        reject(new AppError(missing?"Install Python and the backend requirements first.":
          "Could not preserve this layout. Keep edits within existing lines, shorten replacements or use TXT.",missing?503:422));
      });
    proc.stdin?.on("error",()=>{}).end(JSON.stringify({original,text,raw:file.buffer.toString("base64"),pdf:file.originalname.toLowerCase().endsWith(".pdf")}));
  });
}
