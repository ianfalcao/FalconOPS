"""Valida o M2 no WebKitGTK. Uso: python tests/m2_desktop.py caminho/do/falconops."""

import hashlib
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def wait(predicate, description):
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        if predicate():
            return
        time.sleep(0.08)
    raise AssertionError(description)


class Desktop:
    def __init__(self, port):
        self.url = f"http://127.0.0.1:{port}"
        self.session = ""

    def request(self, path, data=None, method=None):
        body = json.dumps(data).encode() if data is not None else None
        req = Request(self.url + path, data=body, method=method,
                      headers={"Content-Type": "application/json"})
        try:
            with urlopen(req, timeout=30) as response:
                return json.load(response)["value"]
        except HTTPError as error:
            raise RuntimeError(error.read().decode()) from error

    def ready(self):
        try:
            return self.request("/status")["ready"]
        except URLError:
            return False

    def js(self, script, *args):
        return self.request(self.session + "/execute/sync", {"script": script, "args": args})

    def click(self, name, contains=False):
        wait(lambda: self.js("""
            const button = [...document.querySelectorAll('button')].find(b =>
                !b.matches(':disabled') && (arguments[1] ? b.innerText.includes(arguments[0])
                : b.innerText.trim() === arguments[0]));
            if (button) button.click();
            return !!button;
        """, name, contains), f"Botão indisponível: {name}")

    def field(self, label, value):
        wait(lambda: self.js("""
            const el = [...document.querySelectorAll('label')].find(l =>
                l.firstChild?.textContent.trim() === arguments[0])?.querySelector('input,textarea,select');
            if (!el || el.matches(':disabled')) return false;
            Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el,arguments[1]);
            el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
            return true;
        """, label, value), f"Campo indisponível: {label}")


def scenario(ui, vault):
    ui.click("Abrir engajamentos")
    ui.click("Novo engajamento")
    ui.field("Nome do projeto", "Aceite do M2")
    ui.field("Cliente", "Cliente de teste")
    ui.click("Criar e abrir")
    ui.click("Revisar contrato", contains=True)
    # Os eventos carregam PNGs reais sem alterar o clipboard pessoal da sessão.
    ui.js("""
        const data = new DataTransfer(), canvas = document.createElement('canvas');
        canvas.width=640; canvas.height=320;
        for (const [i,color] of ['#642','#358','#679'].entries()) {
            const ctx=canvas.getContext('2d');
            ctx.fillStyle=color; ctx.fillRect(0,0,640,320);
            const bytes=Uint8Array.from(atob(canvas.toDataURL().split(',')[1]), c=>c.charCodeAt(0));
            data.items.add(new File([bytes], 'captura-'+i+'.png', {type:'image/png'}));
        }
        window.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
    """)
    wait(lambda: ui.js("return document.querySelectorAll('.evidence-grid button').length===3"),
         "Os três prints devem aparecer na galeria")
    ui.click("Inserir nas notas")
    ui.click("Pré-visualizar")
    wait(lambda: ui.js("""
        const img=document.querySelector('.md img');document.querySelector('.md')?.scrollIntoView();
        return img?.naturalWidth===480;
    """), "A prévia Markdown deve exibir a miniatura local")
    ui.click("Criar achado a partir deste item")
    ui.field("Título do achado", "Revisão de sessão")
    ui.field("Severidade", "high")
    ui.field("Versão CVSS", "3.1")
    ui.field("Score CVSS", "7.1")
    ui.click("captura-0.png", contains=True)
    ui.click("Inserir nas notas")
    ui.click("Pré-visualizar descrição")
    wait(lambda: ui.js("""
        document.querySelector('.md')?.scrollIntoView();
        return document.querySelector('.md img')?.naturalWidth===480;
    """), "A descrição do achado deve renderizar o print vinculado")
    ui.js("""
        const checks=document.querySelectorAll('.evidence-grid input[type=checkbox]');
        checks[0].click();checks[1].click();
    """)
    ui.click("Retirar selecionadas do relatório")
    ui.click("Novo achado")
    ui.field("Título do achado", "Política de logs")
    ui.field("Severidade", "low")
    ui.click("Busca")
    ui.field("Buscar no projeto", "revisao sessao")
    ui.field("Severidade da busca", "high")
    ui.click("Revisão de sessão", contains=True)
    wait(lambda: ui.js("return document.querySelector('.evidence-gallery h3')?.innerText.includes('(3)')"),
         "O resultado deve abrir o achado com as três evidências")
    ui.click("Dashboard")
    counts = ui.js("""
        return Object.fromEntries([...document.querySelectorAll('[aria-label="Achados por severidade"]>div')]
          .map(el=>[el.querySelector('small').innerText,Number(el.querySelector('b').innerText)]));
    """)
    assert counts["Alta"] == counts["Baixa"] == 1 and sum(counts.values()) == 2
    ui.click("Engajamentos")
    ui.click("Aceite do M2", contains=True)
    ui.click("Evidências")
    wait(lambda: ui.js("return document.querySelectorAll('.evidence-grid button').length===3"),
         "O projeto reaberto deve conter os três prints")
    project_file, = vault.glob("*/project.json")
    assert project_file.parent.name == "Aceite do M2"
    doc = json.loads(project_file.read_text())
    assert len(doc["findings"]) == 2 and doc["findings"][0]["cvss"]["score"] == 7.1
    ids = [e["id"] for e in doc["evidence"]]
    item = doc["sections"][0]["items"][0]
    assert ids == item["evidenceIds"] == doc["findings"][0]["evidenceIds"]
    assert "evidence://" + ids[-1] in item["notes"]
    assert "evidence://" + ids[0] in doc["findings"][0]["description"]
    assert [e["includeInReport"] for e in doc["evidence"]] == [False, False, True]
    for evidence in doc["evidence"]:
        data = (project_file.parent / evidence["file"]).read_bytes()
        thumbnail = (project_file.parent / evidence["thumb"]).read_bytes()
        assert hashlib.sha256(data).hexdigest() == evidence["sha256"]
        assert thumbnail[8:12] == b"WEBP"
        assert (evidence["width"], evidence["height"]) == (640, 320)


def main(binary, scenario_fn=scenario):
    with tempfile.TemporaryDirectory(prefix="falconops-m2-") as workspace:
        root = Path(workspace)
        vault = root / "Vault de teste"
        vault.mkdir()
        config = root / "config/falconops/config.json"
        config.parent.mkdir(parents=True)
        config.write_text(json.dumps({"vault": str(vault)}))
        env = dict(os.environ, TAURI_WEBVIEW_AUTOMATION="true", XDG_CONFIG_HOME=str(root/"config"),
                   XDG_CACHE_HOME=str(root/"cache"), XDG_DATA_HOME=str(root/"data"))
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        driver = subprocess.Popen(["WebKitWebDriver", "--host=127.0.0.1", f"--port={port}"], env=env)
        ui = Desktop(port)
        try:
            wait(ui.ready, "WebKitWebDriver indisponível")
            session = ui.request("/session", {"capabilities": {"alwaysMatch": {
                "webkitgtk:browserOptions": {"binary": str(binary.resolve())}}}})
            ui.session = "/session/" + session["sessionId"]
            try:
                scenario_fn(ui, vault)
            except Exception:
                print(ui.js("return document.body.innerText").strip()[-3500:], file=sys.stderr)
                raise
            finally:
                ui.request(ui.session, method="DELETE")
        finally:
            driver.terminate()
            driver.wait(timeout=10)
            # O WebKit termina de gravar o cache depois que a sessão é encerrada.
            time.sleep(0.5)
        print("Teste desktop concluído.")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
