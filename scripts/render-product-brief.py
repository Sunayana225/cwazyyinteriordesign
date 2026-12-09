"""Use the skill rasterizer with installed Word on Windows without LibreOffice."""
import importlib.util
import subprocess
import sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
skill=Path.home()/'.codex/plugins/cache/openai-primary-runtime/documents/26.1022.11436/skills/documents/render_docx.py'
spec=importlib.util.spec_from_file_location('document_renderer',skill)
renderer=importlib.util.module_from_spec(spec);spec.loader.exec_module(renderer)
def word_pdf(doc_path,user_profile,output_dir,stem,verbose=False):
 output=Path(output_dir)/(stem+'.pdf')
 subprocess.run(['powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',str(root/'scripts/render-brief-word.ps1'),'-InputDocument',doc_path,'-OutputPdf',str(output)],check=True,timeout=90,capture_output=True)
 return str(output),'Rendered by installed Microsoft Word because LibreOffice is unavailable.'
renderer.convert_to_pdf=word_pdf
sys.argv=[str(skill),str(root/'docs/itsme and my doc ya know.docx'),'--output_dir',str(root/'test-results/product-brief'),'--emit_pdf']
renderer.main()
