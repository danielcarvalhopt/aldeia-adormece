"""Mobile UI scenarios. Prepare disposable rooms with fixtures.mjs first."""

import base64
import json
import os
import re
import sys
import time
import traceback
from pathlib import Path

from playwright.sync_api import Error as PlaywrightError
from playwright.sync_api import expect, sync_playwright

root = Path(os.environ.get("CARD_TEST_DIR") or "tmp/cards-show")
mode = sys.argv[1]
record = mode == "record"
webkit = mode == "mobile"
base = os.environ.get("BASE_URL", "http://127.0.0.1:3410")
assert re.fullmatch(r"http://(localhost|127\.0\.0\.1):\d+", base)
rooms = json.loads((root / "data/sessions.json").read_text())[mode]
expect.set_options(timeout=4500)


def button(p, name):
    return p.get_by_role("button", name=name, exact=True)


def press(el):
    el.wait_for()
    moved = el.evaluate("""el=>{
      const r=el.getBoundingClientRect();
      if(el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))return false;
      el.scrollIntoView({block:"center",behavior:"instant"});
      return true;
    }""")
    if moved and record:
        el.page.wait_for_timeout(650)
    el.tap()


def tap(p, name):
    press(button(p, name))


def play(browser, k):
    info = rooms[k]
    dest = root / k if record else root / mode / k
    dest.mkdir(exist_ok=True, parents=True)
    data = {
        "id": k,
        "role": info["role"],
        "people": ["Narrador", info["people"][0]["name"]],
        "events": {},
        "shots": [],
        "frames": [[], []],
        "taps": [[], []],
    }
    errors = []
    sessions = {}

    def player(i):
        if i not in sessions:
            token = info["host"] if i == -1 else info["people"][i]["token"]
            p = browser.new_page(
                viewport={
                    "width": 390 if not webkit else 320,
                    "height": 844 if not webkit else 568,
                },
                device_scale_factor=1.2 if record else 1,
                is_mobile=True,
                has_touch=True,
            )
            sessions[i] = p
            p.set_default_timeout(9000)
            p.on("pageerror", lambda e: errors.append(str(e)))
            p.on(
                "console",
                lambda m: errors.append(m.text) if m.type == "error" else None,
            )
            p.add_init_script(
                'sessionStorage.setItem("aldeia-session",JSON.stringify('
                + json.dumps({"token": token, "code": info["code"]})
                + "))"
            )
            p.goto(base, wait_until="domcontentloaded")
            p.locator(".room-code strong").wait_for()
            p.evaluate("document.fonts.ready")
        return sessions[i]

    h, p = player(-1), player(0)
    pages = [h, p]
    if k in [
        "menina",
        "menino-selvagem",
        "javali",
        "lobeco",
        "ratazana",
        "medium",
        "lobo-alfa",
    ]:
        for i, q in enumerate(info["people"]):
            if (k in ["medium", "lobo-alfa"] and i == 1) or q["role"] == "lobeco":
                player(i)
    sinks = []

    def movie(i, page):
        c = page.context.new_cdp_session(page)
        sinks.append(c)
        frames = data["frames"][i]

        def frame(e):
            frames.append(e["metadata"]["timestamp"])
            (dest / f"{i}-{len(frames)}.png").write_bytes(base64.b64decode(e["data"]))
            c.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})

        c.on("Page.screencastFrame", frame)
        page.evaluate(
            """()=>{window.press=[];document.addEventListener("pointerdown",e=>press.push([Date.now()/1000,e.clientX,e.clientY]),true)}"""
        )
        c.send("Page.startScreencast", {"format": "png", "everyNthFrame": 1})

    def title(head, copy):
        key = "start" if not data["shots"] else "step" + str(len(data["shots"]))
        data["events"][key] = time.time()
        data["shots"].append([key, head, copy])

    def hold(tag, t=1.65):
        h.wait_for_timeout(t * 1000 if record else 240)
        for i, page in enumerate(pages):
            if not record:
                page.screenshot(path=dest / f"{tag}-{i}.png")
            assert page.evaluate(
                """()=>{const r=document.querySelector(".room-content");return r && r.scrollWidth<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1}"""
            ), (tag, i, "horizontal overflow")
            assert not page.locator(".toast.error").count(), (
                tag,
                i,
                page.locator(".toast").all_inner_texts(),
            )
        # Hidden controls may pass Playwright's visibility check even under a
        # fixed footer. Check the centre of active in-view controls as well.
        for page in pages:
            masked = page.evaluate("""() => {
              const root=document.querySelector('.room-content').getBoundingClientRect();
              if (document.querySelector('dialog[open]')) return [];
              return [...document.querySelectorAll('.room-content button:enabled')].filter(el=>{
                if(el.closest('details:not([open])'))return false;
                const r=el.getBoundingClientRect();
                const x=r.left+r.width/2, y=r.top+r.height/2;
                if (!r.width || !r.height || r.top<root.top || r.bottom>root.bottom) return false;
                const top=document.elementFromPoint(x,y);
                return !el.contains(top) && !top?.closest('.pack-bar,.ballot-confirmation,.role-options,.pack-sticky');
              }).map(el=>el.innerText || el.outerHTML.slice(0,100));
            }""")
            assert not masked, (tag, page is h, masked)
        assert not errors, errors

    def jump():
        el = h.locator(".pack-jump")
        if el.count():
            el.tap()
            h.wait_for_timeout(480)

    def advance():
        tap(h, "Já li · continuar")
        h.locator(".role-monitor.ready").wait_for(state="hidden")

    def finish_pack():
        tap(h, "Concluir e continuar")
        h.locator(".pack-panel").wait_for(state="hidden")

    def wolves(target, skip=None, split=False):
        h.locator(".pack-panel").wait_for()
        if split:
            jump()
            expect(h.locator(".pack-reopen")).to_be_visible()
            hold("ballot", 1.25)
        else:
            hold("call", 1.7)
        pack = [
            player(i)
            for i, q in enumerate(info["people"])
            if q["role"] == "lobeco" and i != skip
        ]
        for j, q in enumerate(pack):
            el = button(q.locator(".pack-targets"), target)
            press(el)
            expect(el).to_have_attribute("aria-pressed", "true")
            if split and not j:
                hold("vote", 1.3)
        h.locator(".consensus-status.unanimous").wait_for()
        if split:
            title(
                "Todos de acordo",
                "Tiago e Marta votaram em Duarte. Agora, cada um tem de confirmar.",
            )
            hold("agree")
        for i, q in enumerate(reversed(pack)):
            tap(q, "Confirmar o alvo da alcateia")
            if split and not i:
                for screen in pages:
                    expect(screen.locator(".consensus-status")).to_contain_text(
                        "Falta 1 confirmação"
                    )
                hold("one-confirmed", 1.35)
        h.locator(".consensus-status.locked").wait_for()
        if not split:
            jump()

    def choose(names, caption, result, who=p, prefix=""):
        el = who.locator(".role-action")
        expect(h.locator(".step-footer button")).to_be_disabled()
        if names:
            title(*caption)
            for i, name in enumerate(names):
                option = button(el.locator(".pack-targets"), name)
                press(option)
                expect(option).to_have_attribute("aria-pressed", "true")
                if i + 1 < len(names):
                    hold(prefix + "first", 1)
        hold(prefix + "choice", 1.6 if who == p else 0.4)
        tap(el, "Rever a minha escolha")
        expect(el.locator(".confirm-target")).to_be_visible()
        expect(h.locator(".step-footer button")).to_be_disabled()
        hold(prefix + "review", 2.15 if who == p else 0.6)
        title(*result)
        press(
            el.get_by_role("button", name=re.compile("^Confirmar escolha definitiva"))
        )
        expect(el.locator(".confirmed-choice")).to_be_visible()
        if k in ["herdeira", "lobo-alfa"]:
            expect(el.locator(".confirmed-choice")).to_have_text(
                "Herdar a carta de Marta" if k == "herdeira" else "Amaldiçoar Marta"
            )
        if k == "raposa":
            expect(
                el.locator(".power-receipt").get_by_text("Marta", exact=True)
            ).to_have_count(1)
        expect(h.locator(".role-monitor.ready")).to_be_visible()
        expect(h.locator(".step-footer button")).to_be_enabled()
        hold(prefix + "confirmed", 2.85)

    def reveal(secret, head, copy):
        box = p.locator(".secret-mail:not(.waiting)")
        expect(box).to_have_count(1)
        expect(box.locator("dialog")).to_have_count(0)
        hold("delivered", 2.75)
        title(head, copy)
        tap(box, "Consultar em privado")
        expect(box.locator("dialog")).to_contain_text(secret)
        hold("open", 4.1)
        tap(box, "Ocultar a resposta")
        expect(box.locator("dialog")).to_have_count(0)
        hold("hidden", 1.6)

    def vote(name, change=False):
        press(button(p.locator(".day-candidates"), name))
        hold("proposal" + name, 1.1)
        tap(p, "Atualizar voto" if change else "Confirmar voto")
        expect(p.locator(".vote-feedback")).to_contain_text("Voto registado")
        hold("vote" + name, 1.5)

    def narration(text):
        expect(h.locator(".narrator-script")).to_contain_text(text)

    try:
        if k in ["cacador", "ratazana"]:
            jump()
        if k in ["aldeao", "bebado"]:
            expect(h.locator(".vote-wait")).to_be_visible()
            expect(h.locator(".vote-leaders")).to_have_count(1)
        h.wait_for_timeout(480 if record else 120)
        if record:
            for i, page in enumerate(pages):
                movie(i, page)
            h.wait_for_timeout(420)
        if k in ["javali", "menina", "menino-selvagem"]:
            if k == "menino-selvagem":
                title(
                    "O Modelo",
                    "Na primeira noite, Tiago escolhe uma pessoa cujo destino mudará o seu.",
                )
                hold("start", 2.3)
                choose(
                    ["Marta"],
                    (
                        "Uma ligação",
                        "Enquanto jogar pela aldeia, Tiago não pode votar em Marta.",
                    ),
                    (
                        "Modelo escolhido",
                        "Se Marta morrer, Tiago passa a jogar pela alcateia.",
                    ),
                )
            else:
                title(
                    "Na primeira noite",
                    "O narrador reconhece o lugar de Tiago. O faro depende dos vizinhos vivos."
                    if k == "javali"
                    else "A Menina pode espreitar quando os Lobos acordam. Se for vista, paga com a vida.",
                )
                hold("start", 2.4)
                tap(p, "Compreendi")
                h.locator(".role-monitor.ready").wait_for()
                hold("confirmed", 2.05)
            title(
                "A caçada",
                "Os Lobos escolhem não atacar esta noite."
                if k == "javali"
                else "A alcateia chega a acordo e confirma Marta como vítima.",
            )
            advance()
            wolves("Não atacar nesta noite" if k == "javali" else "Marta")
            hold("pack", 1.75)
            if k == "menina":
                title(
                    "Foi vista",
                    "O narrador regista que a Menina foi descoberta. A vítima muda.",
                )
                tap(h, "A Menina foi vista a espreitar")
                expect(h.locator(".girl-seen")).to_contain_text("Registado")
                if not webkit:
                    expect(h.locator(".table-shortcut")).to_be_in_viewport(ratio=1)
                expect(h.locator(".consensus-status")).to_contain_text("Vítima · Tiago")
                for i, q in enumerate(info["people"]):
                    if q["role"] == "lobeco":
                        expect(
                            player(i).locator(".consensus-status")
                        ).not_to_contain_text("Tiago")
                hold("caught", 2.35)
            title(
                "Ao amanhecer",
                {
                    "javali": "Há pelo menos um Lobo junto ao Javali. A aldeia ouve o aviso sem conhecer o nome.",
                    "menina": "Tiago morre no lugar de Marta. O motivo fica numa mensagem privada.",
                    "menino-selvagem": "A aldeia sabe que Marta morreu. Só Tiago recebe a mensagem sobre o seu Modelo.",
                }[k],
            )
            finish_pack()
            if k == "javali":
                narration("O Javali fareja o perigo!")
                expect(p.locator(".chapter")).to_contain_text("fareja o perigo")
                hold("morning", 3.2)
            elif k == "menina":
                narration("Tiago morreu")
                reveal(
                    "Foste vista",
                    "Em segredo",
                    "Tiago consulta a consequência e volta a ocultá-la.",
                )
            else:
                narration("Marta morreu")
                reveal(
                    "És agora Lobo",
                    "Mudança de lado",
                    "Tiago descobre que, na próxima caçada, vai acordar com os Lobos.",
                )
        elif k == "lobeco":
            title(
                "Dois Lobos",
                "Tiago e Marta participam na caçada. Cada um pode ver o voto do outro.",
            )
            hold("start", 2.2)
            wolves("Duarte", split=True)
            title(
                "Decisão fechada",
                "Depois das duas confirmações, o alvo fica bloqueado e o narrador pode avançar.",
            )
            hold("confirmed", 2.5)
            finish_pack()
            narration("Duarte morreu")
            title(
                "A aldeia acorda",
                "A aldeia conhece a vítima. Os votos dos Lobos permanecem em segredo.",
            )
            hold("morning", 2.9)
        elif k in ["aldeao", "bebado"]:
            title(
                "A primeira votação",
                "Sete pessoas já votaram. Tiago ainda pode influenciar o resultado."
                if k == "aldeao"
                else "Se for o mais votado no primeiro dia, o Bêbado vence sozinho.",
            )
            hold("start", 2.25)
            before = h.locator("#close-vote").bounding_box()
            vote("Marta")
            expect(h.locator(".all-voted")).to_be_visible()
            expect(h.locator(".vote-leaders")).to_have_count(1)
            if k == "aldeao" and not webkit:
                assert (
                    abs(h.locator("#close-vote").bounding_box()["y"] - before["y"]) <= 2
                ), "close vote button moved"
            if k == "aldeao":
                title(
                    "Mudar de ideias",
                    "Tiago muda a suspeita de Marta para Duarte. Só a confirmação substitui o voto.",
                )
                vote("Duarte", True)
            title(
                "O veredicto",
                "O narrador fecha os votos. A aldeia elimina Duarte."
                if k == "aldeao"
                else "A aldeia escolheu Tiago. Ao eliminá-lo, deu-lhe a vitória.",
            )
            tap(h, "Encerrar votação")
            if k == "bebado":
                for q in pages:
                    expect(q.locator(".ending h2")).to_contain_text("Bêbado")
                expect(p.locator(".final-moment")).to_contain_text("Venceste")
            else:
                expect(p.locator(".chapter")).to_contain_text("Duarte")
            hold("result", 3.65)
        elif k == "ratazana":
            title(
                "A vítima",
                "A alcateia escolheu Tiago. A Ratazana vai deixar um último efeito na mesa.",
            )
            hold("start", 2.2)
            tap(p, "Revelar a minha carta")
            hold("card", 2.3)
            finish_pack()
            narration("Tiago morreu")
            reveal(
                "Infetaste um Lobo",
                "O contágio",
                "O primeiro Lobo à esquerda fica infetado. A sua identidade continua em segredo.",
            )
            title(
                "O fim do dia",
                "A aldeia abstém-se. O narrador precisa de confirmar o fecho sem votos.",
            )
            tap(h, "Abrir votação")
            hold("zero", 1.85)
            tap(h, "Encerrar votação")
            expect(h.get_by_role("dialog")).to_contain_text("Ainda faltam 7 votos")
            hold("missing", 2.4)
            tap(h, "Confirmar fecho")
            narration("sem eliminar ninguém")
            hold("abstained", 2.2)
            title(
                "Na noite seguinte",
                "O Lobo infetado já não participa na caçada. Só Leonor vota.",
            )
            tap(h, "Adormecer a aldeia")
            wolves("Não atacar nesta noite", skip=2)
            hold("next", 2)
            title(
                "Segundo amanhecer",
                "O narrador anuncia o efeito da infeção. Duarte morreu durante a noite.",
            )
            finish_pack()
            narration("infeção da Ratazana")
            assert h.locator(".narrator-script").inner_text().count("Duarte") == 1
            expect(p.locator(".chapter")).to_contain_text("Duarte")
            hold("result", 3.3)
        elif k == "medium":
            title(
                "A segunda noite",
                "Marta saiu na votação de ontem. Pode enviar uma única letra ao Médium.",
            )
            waiting = p.locator(".secret-mail.waiting")
            expect(waiting).to_be_visible()
            assert (
                waiting.locator("small").bounding_box()["y"]
                > waiting.locator("strong").bounding_box()["y"]
            )
            hold("start", 2.4)
            sender = player(1)
            sender.get_by_label("Letra para o Médium").fill("D")
            choose(
                [],
                None,
                (
                    "Uma só letra",
                    "Marta confirma a mensagem no seu telemóvel. O Médium ainda não a pode ler.",
                ),
                sender,
            )
            title(
                "Resposta entregue",
                "Ao terminar a chamada, o narrador faz chegar a pista a Tiago.",
            )
            advance()
            reveal(
                "«D»",
                "A pista",
                "Tiago abre a carta. A letra pode orientar a discussão, mas não prova uma identidade.",
            )
        else:
            regular(
                k,
                p,
                h,
                player,
                title,
                hold,
                choose,
                reveal,
                advance,
                finish_pack,
                narration,
            )
        expect(h.locator(".narration-heading")).to_have_count(0)
        if h.locator(".table-shortcut").count():
            expect(h.locator(".table-shortcut")).not_to_contain_text(" 1 eliminados")
        if k in ["menina", "cacador", "ratazana", "insignia"]:
            expect(p.locator(".player-events")).not_to_contain_text("Médium")
        if record:
            data["events"]["end"] = time.time()
            for i, page in enumerate(pages):
                sinks[i].send("Page.stopScreencast")
                data["taps"][i] = page.evaluate("press")
            (dest / "timing.json").write_text(json.dumps(data))
        print(
            "PASS", k, len(data["shots"]), [len(f) for f in data["frames"]], flush=True
        )
    except Exception:
        for i, page in enumerate(pages):
            page.screenshot(path=dest / f"failed{i}.png")
            print(k, i, page.locator(".room-content").inner_text()[:800])
        raise
    finally:
        if not webkit:
            for page in sessions.values():
                page.close()


def regular(
    k, p, h, player, title, hold, choose, reveal, advance, finish_pack, narration
):
    if k == "cacador":
        title(
            "A última escolha",
            "A alcateia escolheu Tiago. Antes de sair, o Caçador ainda tem uma decisão.",
        )
        hold("attack", 2.3)
        finish_pack()
    call, picks, review, sent, ending = {
        "cacador": (
            "O Caçador escolhe imediatamente quem leva consigo.",
            ["Duarte"],
            "Tiago escolhe Duarte. Não há discussão nem defesa.",
            "O selo confirma a escolha. O narrador já pode anunciar o resultado.",
            "O narrador anuncia as duas mortes e a consequência do último disparo.",
        ),
        "ladrao": (
            "No turno preliminar, só o Ladrão pode consultar as duas reservas.",
            [],
            "Tiago escolhe ficar com o Lobeco.",
            "Tiago confirma a troca. O narrador vê que vai trocar de carta, sem revelar qual.",
            "O narrador chama a alcateia. Tiago já participa nesta caçada.",
        ),
        "herdeira": (
            "A aldeia votou em Marta. A Herdeira decide antes da revelação da carta.",
            ["Usar o poder"],
            "Tiago aceita herdar uma identidade que ainda não conhece.",
            "A decisão foi recebida. A carta permanece tapada até à resolução.",
            "A Herdeira pode consultar a nova carta em privado.",
        ),
        "lobo-alfa": (
            "A alcateia escolheu Marta. Tiago pode poupar a vítima e convertê-la em Lobo.",
            ["Usar o poder"],
            "A maldição só pode ser usada uma vez na partida.",
            "Tiago confirma. Marta só recebe a mensagem quando o narrador avançar.",
            "Marta sobrevive. A conversão é privada e o guião não revela a mudança.",
        ),
        "lobo-vermelho": (
            "A alcateia escolheu Marta. Enquanto nenhum Lobo morrer, há uma segunda caçada.",
            ["Bruno"],
            "Marta já foi escolhida pela alcateia. Tiago escolhe Bruno como segunda vítima.",
            "A escolha de Bruno fica fechada. O resto da aldeia continua a dormir.",
            "O narrador anuncia as duas vítimas da noite. Os atacantes ficam em segredo.",
        ),
        "lobo-judas": (
            "Tiago quer ser o último sobrevivente e pode trair a própria alcateia.",
            ["Marta"],
            "O único alvo possível é o outro Lobo, Marta.",
            "O Lobo Judas confirma a traição. Só o narrador vê a escolha.",
            "A aldeia sabe que Marta morreu. O guião não identifica o responsável.",
        ),
        "inquisidor": (
            "Há dois Lobos nesta partida. Para salvar a aldeia, Tiago tem de encontrar ambos.",
            ["Duarte", "Leonor"],
            "Tiago revê os dois suspeitos. Se falhar, morre.",
            "A acusação fica fechada. O narrador termina a chamada.",
            "Tiago acertou nos dois Lobos. A aldeia vence de imediato.",
        ),
        "raposa": (
            "A Raposa investiga três pessoas. Tiago escolhe apenas o lugar central.",
            ["Marta"],
            "O trio inclui Tiago, Marta e Duarte. Só contam vizinhos vivos.",
            "Tiago confirma o trio. Se não houver um Lobo, perde o faro.",
            "O narrador recebe apenas a confirmação de entrega. A resposta continua fechada.",
        ),
        "policia": (
            "O Polícia tem dois poderes independentes. Pode usar cada um uma vez.",
            ["Marta"],
            "Marta ficará sem falar nem votar no dia seguinte.",
            "A prisão está confirmada. O narrador mantém o Polícia acordado.",
            "Ao amanhecer, a aldeia ouve quem não vota e quem não pode receber votos.",
        ),
        "careto": (
            "O Careto pode trocar duas cartas uma vez. Pode incluir a sua.",
            ["Tiago", "Duarte"],
            "Tiago escolhe trocar de carta com Duarte.",
            "A troca está confirmada. As novas identidades continuam tapadas.",
            "O narrador pede a todos que confirmem a carta sem identificar quem trocou.",
        ),
        "insignia": (
            "Tiago foi eliminado. Antes de sair, escolhe quem vai receber a Insígnia.",
            ["Marta"],
            "Marta terá voto duplo e será responsável pelos desempates.",
            "A sucessão fica decidida. O narrador termina o anúncio.",
            "A Insígnia passa publicamente de Tiago para Marta.",
        ),
    }[k]
    title("A chamada" if k != "insignia" else "A sucessão", call)
    p.locator(".role-action").wait_for()
    if k == "lobo-vermelho":
        expect(button(p.locator(".role-action"), "Marta")).to_have_count(0)
    if k == "herdeira":
        for page in (h, p):
            expect(page.locator(".phase-moment")).to_contain_text("Veredicto")
        expect(h.locator(".script-next")).to_contain_text("Resolver a eliminação")
    hold("start", 3.15)
    if k == "ladrao":
        title(
            "Em privado",
            "Tiago revela as duas reservas. Pode manter a carta ou escolher uma das duas.",
        )
        tap(p, "Revelar as reservas")
        expect(button(p, "Manter a minha carta")).to_be_visible()
        if not webkit:
            expect(button(p, "Consultar a minha carta")).to_be_in_viewport(ratio=1)
        expect(button(p, "Rever a minha escolha")).to_be_disabled()
        hold("reserves", 2.9)
        title("Uma nova carta", review)
        tap(p.locator(".reserve-cards"), "Lobeco")
    choose(picks, ("A escolha", review), ("Confirmação", sent))
    advance()
    if k == "policia":
        title(
            "Imunidade",
            "O segundo poder protege uma pessoa da votação, sem a impedir de votar.",
        )
        p.locator(".imunidade-action").wait_for()
        hold("immune", 2.2)
        choose(
            ["Duarte"],
            ("A segunda escolha", "Tiago decide proteger Duarte."),
            (
                "Proteção confirmada",
                "Ambos os poderes foram usados. Só o narrador vê as escolhas antes do dia.",
            ),
            prefix="second",
        )
        advance()
    title(
        "O desfecho"
        if k in ["insignia", "inquisidor", "herdeira"]
        else "A caçada"
        if k == "ladrao"
        else "Ao amanhecer",
        ending,
    )
    if k == "raposa":
        narration("A aldeia acorda")
        reveal(
            "pelo menos um Lobo",
            "O faro da Raposa",
            "O trio contém pelo menos um Lobo. Tiago conserva o poder sem saber quem é.",
        )
    elif k in ["careto", "herdeira", "ladrao"]:
        if k == "ladrao":
            expect(p.locator(".pack-player")).to_be_visible()
            expect(p.locator(".secret-mail")).to_be_in_viewport()
        reveal(
            "Caçador" if k == "herdeira" else "Lobeco",
            "Atrás do dorso",
            "Tiago abre a mensagem e só então vê a nova carta."
            if k != "ladrao"
            else "A mensagem privada confirma a carta do Lobeco.",
        )
    else:
        if k == "lobo-alfa":
            narration("sem vítimas")
            q = player(1)
            tap(q.locator(".secret-mail"), "Consultar em privado")
            expect(q.locator(".private-reply")).to_contain_text("És agora Lobo")
            tap(q, "Ocultar a resposta")
        if k == "policia":
            narration("Marta não pode falar nem votar")
            expect(p.locator(".chapter")).to_contain_text("Duarte tem imunidade")
        if k == "lobo-vermelho":
            narration("Marta e Bruno")
        if k == "lobo-judas":
            narration("Marta morreu")
        if k == "cacador":
            narration("Tiago levou Duarte")
        if k == "inquisidor":
            for page in [h, p]:
                expect(page.locator(".ending h2")).to_contain_text("Inquisidor")
        if k == "insignia":
            for page in [p, h]:
                expect(page.locator(".badge-passage")).to_contain_text("Marta")
        hold("result", 3.3)


if __name__ == "__main__":
    failed = []
    with sync_playwright() as auto:
        if webkit:
            opts = {}
            path = os.environ.get("QA_WEBKIT")
            if path:
                opts["executable_path"] = path
        else:
            browser = auto.chromium.launch(
                executable_path=os.environ.get("CHROME_PATH")
            )
        for k in sys.argv[2:] or rooms:
            print("START", k, flush=True)
            if webkit:
                browser = auto.webkit.launch(**opts)
            try:
                play(browser, k)
            except (AssertionError, PlaywrightError):
                traceback.print_exc()
                failed.append(k)
                if not webkit:
                    for c in browser.contexts:
                        c.close()
            if webkit:
                browser.close()
        if not webkit:
            browser.close()
    print("FAILED", failed, flush=True)
    sys.exit(1 if failed else 0)
