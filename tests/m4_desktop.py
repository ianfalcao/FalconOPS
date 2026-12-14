"""Aceite de desempenho e navegação do editor no WebKitGTK."""
import json
from pathlib import Path
import sys
from uuid import uuid4

from m2_desktop import main, wait


def scenario(ui, vault):
    ui.click("Abrir engajamentos")
    ui.click("Criar primeiro projeto")
    ui.field("Nome do projeto", "Mil itens")
    ui.field("Cliente", "Exemplo")
    ui.click("Criar e abrir")
    ui.click("Engajamentos")
    wait(lambda: ui.js("return !!document.querySelector('.project-shelf button')"), "Lista de projetos")
    path = vault / "Mil itens/project.json"
    project = json.loads(path.read_text())
    section = project["sections"][0]
    source = section["items"][0]
    section["items"] = [dict(source, id=str(uuid4()), title=f"Item {i+1}", order=i) for i in range(1000)]
    project["sections"] = [section]
    path.write_text(json.dumps(project))

    ui.js("""
        window.failures = [];
        window.addEventListener('error', event => failures.push(event.message));
        window.addEventListener('unhandledrejection', event => failures.push(String(event.reason)));
        const logError = console.error;
        console.error = (...args) => { failures.push(args.join(' ')); logError(...args); };
        const observer = new MutationObserver(() => {
            if (document.querySelectorAll('.items button').length !== 1000) return;
            observer.disconnect();
            requestAnimationFrame(() => requestAnimationFrame(() => {
                window.elapsed = performance.now() - start;
            }));
        });
        observer.observe(document.body, {childList:true, subtree:true});
        const start = performance.now();
        document.querySelector('.project-shelf button').click();
    """)
    wait(lambda: ui.js("return !!window.elapsed"), "Renderização de 1.000 itens")
    elapsed = ui.js("return window.elapsed")
    print(f"Abertura de 1.000 itens em {elapsed:.0f} ms")
    assert elapsed < 2000, elapsed
    ui.js("window.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true}))")
    wait(lambda: ui.js("return document.activeElement.role === 'combobox'"), "Foco na paleta")
    ui.js("""
        const input = document.activeElement;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Item 1000');
        input.dispatchEvent(new Event('input',{bubbles:true}));
    """)
    wait(lambda: ui.js("return document.querySelector('[aria-selected=true]')?.innerText.includes('Item 1000')"),
         "Busca do último item")
    ui.js("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))")
    wait(lambda: ui.js("return document.querySelector('.detail-editor input')?.value==='Item 1000'"), "Abrir item")
    ui.js("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete'}))")
    wait(lambda: ui.js("return document.activeElement.innerText==='Cancelar'"), "Foco na ação segura")
    ui.js("document.querySelector('dialog').dispatchEvent(new Event('cancel',{cancelable:true}))")
    wait(lambda: ui.js("return !document.querySelector('dialog[open]')"), "Cancelar exclusão")
    assert ui.js("return document.querySelectorAll('.items button').length") == 1000
    errors = ui.js("return window.failures")
    assert not errors, errors


if __name__ == "__main__":
    main(Path(sys.argv[1]), scenario)
