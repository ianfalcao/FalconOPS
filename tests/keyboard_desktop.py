"""Percorre o FalconOps com eventos de teclado enviados pelo WebKitWebDriver."""
from pathlib import Path
import sys

from m2_desktop import main, wait

TAB, ENTER, CTRL, ESC = "\ue004", "\ue007", "\ue009", "\ue00c"


def scenario(ui, vault):
    violations = []
    ui.js("""
        window.failures = [];
        window.addEventListener('error', event => failures.push(event.message));
        window.addEventListener('unhandledrejection', event => failures.push(String(event.reason)));
        const logError = console.error;
        console.error = (...args) => { failures.push(args.join(' ')); logError(...args); };
    """)
    ui.js((Path(__file__).resolve().parents[1] / "node_modules/axe-core/axe.min.js").read_text())

    def audit(screen):
        ui.js("""
            window.auditResult = null;
            axe.run(document, {runOnly: ['wcag2a','wcag2aa','wcag21a','wcag21aa']})
                .then(result => window.auditResult = result.violations.map(v =>
                    [v.id, v.nodes.slice(0, 3).map(n => n.target)]))
                .catch(error => window.auditResult = [String(error)]);
        """)
        wait(lambda: ui.js("return window.auditResult !== null"), "Auditoria de " + screen)
        for issue in ui.js("return window.auditResult"):
            violations.append((screen, issue))

    def keys(text, modifier=None):
        events = []
        if modifier:
            events.append({"type": "keyDown", "value": modifier})
        for char in text:
            events.extend({"type": action, "value": char} for action in ("keyDown", "keyUp"))
        if modifier:
            events.append({"type": "keyUp", "value": modifier})
        ui.request(ui.session + "/actions", {"actions": [
            {"type": "key", "id": "keyboard", "actions": events}
        ]})

    def button(name):
        for _ in range(40):
            if ui.js("return document.activeElement.matches('button') && document.activeElement.innerText.trim()===arguments[0]", name):
                keys(ENTER)
                return
            keys(TAB)
        raise AssertionError("Botão inacessível pelo teclado: " + name)

    wait(lambda: ui.js("return !!document.querySelector('.vault-copy .primary:enabled')"), "Vault pronto")
    audit("Vault escuro")
    button("Claro")
    audit("Vault claro")
    button("Escuro")
    button("Abrir engajamentos")
    button("Novo engajamento")
    audit("Novo projeto")
    keys("Teclado")
    keys(TAB)
    keys("Exemplo")
    button("Criar e abrir")
    wait(lambda: ui.js("return !!document.querySelector('.editor')"), "Abrir checklist")
    audit("Checklist")
    keys("k", CTRL)
    wait(lambda: ui.js("return document.activeElement.role==='combobox'"), "Foco na busca")
    audit("Paleta")
    keys("revisar contrato")
    keys(ENTER)
    wait(lambda: ui.js("return !!document.querySelector('.detail-editor input')"), "Item aberto")
    wait(lambda: ui.js("return document.activeElement.matches('.detail-editor input')"), "Foco no título do item")
    keys(ENTER, CTRL)
    wait(lambda: ui.js("return document.querySelector('.detail-editor select').value==='done'"), "Marcar como feito")
    keys("k", CTRL)
    keys(ESC)
    wait(lambda: ui.js("return document.activeElement.matches('.detail-editor input')"), "Restaurar foco após Esc")
    audit("Item")
    button("Criar achado a partir deste item")
    wait(lambda: ui.js("return !!document.querySelector('.findings fieldset')"), "Novo achado")
    audit("Achados")
    keys("p", CTRL)
    wait(lambda: ui.js("return document.querySelector('canvas')?.width>800"), "Prévia do relatório")
    audit("Relatório")
    button("Exportar PDF")
    wait(lambda: (vault / "Teclado/report/report.pdf").exists(), "PDF no vault")
    button("Exportar Markdown")
    md = vault / "Teclado/report/report.md"
    wait(md.exists, "Markdown no vault")
    assert "Revisar contrato" in md.read_text()
    assert not violations, violations
    errors = ui.js("return window.failures")
    assert not errors, errors


if __name__ == "__main__":
    main(Path(sys.argv[1]), scenario)
