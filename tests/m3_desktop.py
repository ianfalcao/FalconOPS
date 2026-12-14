"""Teste de relatório no WebKitGTK com pdftotext e pdfimages (Poppler)."""
from pathlib import Path
import json
import subprocess
import sys

import m2_desktop



def report_scenario(ui, vault):
    m2_desktop.scenario(ui, vault)
    project, = vault.glob("*/project.json")
    evidence = json.loads(project.read_text())["evidence"]
    folder = project.parent / "report"
    ui.click("Relatório")
    ui.field("Resumo executivo", "Validação de integração.")
    ui.field("Autor", "José")
    ui.click("Pré-visualizar relatório")
    m2_desktop.wait(lambda: ui.js("return document.querySelector('canvas')?.width > 800"),
                    "A prévia deve exibir a capa do PDF")
    assert not (folder / "report.pdf").exists()
    ui.click("Próxima")
    m2_desktop.wait(lambda: ui.js("return document.body.innerText.includes('Página 2 de')"),
                    "Paginação da prévia")
    ui.click("Exportar Markdown")
    md = folder / "report.md"
    m2_desktop.wait(md.exists, "Exportação Markdown")
    content = md.read_text()
    assert "Validação de integração." in content
    assert "evidence://" not in content
    assert "../" + evidence[2]["file"] in content
    for excluded in evidence[:2]:
        assert excluded["file"] not in content
    ui.click("Exportar PDF")
    pdf = folder / "report.pdf"
    m2_desktop.wait(pdf.exists, "Exportação PDF")
    text = subprocess.check_output(["pdftotext", pdf, "-"], text=True)
    assert "Validação de integração." in text and "José" in text
    assert "Revisão de sessão" in text and "Política de logs" in text
    assert "Evidência 1" in text and "Evidência 2" not in text
    assert text.count("\f") >= 2
    images = subprocess.check_output(["pdfimages", "-list", pdf], text=True)
    assert sum(line.split()[2] == "image" for line in images.splitlines()[2:]) == 1, images
    ui.field("Autor", "Outra pessoa")
    assert not ui.js("return document.body.innerText.includes('Exportar PDF')")


if __name__ == "__main__":
    m2_desktop.main(Path(sys.argv[1]), report_scenario)
