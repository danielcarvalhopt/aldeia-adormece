import XCTest

final class SafariTests: XCTestCase {
  let s = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  func cap(_ name: String) {
    usleep(300000)
    let a = XCTAttachment(screenshot: s.screenshot())
    a.lifetime = .keepAlways
    a.name = name
    add(a)
  }
  func verify(_ e: XCUIElement) {
    if !e.exists && !e.waitForExistence(timeout: 8) {
      cap("missing")
      XCTFail("Missing element \(e)")
    }
  }
  @discardableResult func relay(_ op: String) throws -> String {
    var req = URLRequest(url: URL(string: "http://127.0.0.1:3192/" + op)!)
    req.httpMethod = "POST"
    req.setValue("safari-gameplay", forHTTPHeaderField: "X-Local")
    let done = expectation(description: "relay")
    var text = ""
    URLSession.shared.dataTask(with: req) { data, resp, err in
      text = String(data: data ?? Data(), encoding: .utf8) ?? ""
      if let err = err { print(err) }
      done.fulfill()
    }.resume()
    wait(for: [done], timeout: 40)
    XCTAssertFalse(text.isEmpty || text.hasPrefix("ERR"), "Relay returned \(text)")
    return text
  }
  func drag(_ up: Bool = true) {
    s.coordinate(withNormalizedOffset: CGVector(dx: 0.72, dy: up ? 0.69 : 0.32))
      .press(
        forDuration: 0.07,
        thenDragTo: s.coordinate(withNormalizedOffset: CGVector(dx: 0.72, dy: up ? 0.42 : 0.59)))
  }
  func tap(_ name: String) {
    // Safari exposes aria-pressed controls to XCTest as switches.
    let b = s.switches[name].exists ? s.switches[name] : s.buttons[name]
    verify(b)
    usleep(220000)
    // Keep the tap clear of the header and bottom tabs on a portrait iPhone 18 Pro.
    let upper: CGFloat = 223
    let lower: CGFloat = s.frame.maxY - 176
    if name != "Sair da sala" {
      for _ in 0..<3 {
        let y = b.frame.midY
        if y > lower { drag() } else if y < upper { drag(false) } else { break }
        usleep(420000)
      }
    }
    b.tap()
  }
  // Check before tapping. XCTest can otherwise scroll an offscreen control into view.
  func checkGuide(_ name: String) {
    let control = s.buttons[name]
    verify(control)
    let tabs = s.buttons["A partida"]
    let browserTabs = s.buttons["TabOverviewButton"]
    verify(browserTabs)
    let frame = control.frame
    print("GUIDE \(name) \(frame), navigation \(tabs.frame.minY), Safari \(browserTabs.frame.minY)")
    XCTAssertGreaterThanOrEqual(frame.height, 44)
    XCTAssertGreaterThanOrEqual(frame.minX, s.frame.minX)
    XCTAssertLessThanOrEqual(frame.maxX, s.frame.maxX)
    XCTAssertGreaterThanOrEqual(frame.minY, s.buttons["Sair da sala"].frame.maxY)
    XCTAssertLessThanOrEqual(frame.maxY, tabs.frame.minY)
    XCTAssertLessThanOrEqual(tabs.frame.maxY, browserTabs.frame.minY)
    XCTAssertTrue(control.isHittable)
  }
  func tapGuide(_ name: String) {
    checkGuide(name)
    let frame = s.buttons[name].frame
    s.coordinate(withNormalizedOffset: .zero)
      .withOffset(CGVector(dx: frame.midX, dy: frame.midY)).tap()
  }
  func enter(_ value: String, in field: XCUIElement) {
    field.typeText(value)
    // Wait for Safari to publish the complete value to the accessibility tree.
    let filled = XCTNSPredicateExpectation(
      predicate: NSPredicate(format: "value == %@", value), object: field)
    XCTAssertEqual(XCTWaiter.wait(for: [filled], timeout: 5), .completed)
  }
  func leave() {
    tap("Sair da sala")
    tap("Voltar ao início")
    usleep(600000)
  }
  func start() {
    continueAfterFailure = false
    s.activate()
    if s.buttons["Done"].exists { s.buttons["Done"].tap() }
    if s.buttons["Retomar a partida"].exists { s.buttons["Retomar a partida"].tap() }
    if s.buttons["Fechar"].exists {
      s.buttons["Fechar"].tap()
      usleep(600000)
    }
    if s.buttons["Sair da sala"].exists { leave() }
    s.swipeUp()
  }
  func testHost() throws {
    start()
    tap("Quero narrar")
    tap("Criar aldeia")
    verify(s.buttons["Bloco de notas"])
    let code = s.buttons.matching(NSPredicate(format: "label MATCHES %@", "[0-9]{6}")).firstMatch
      .label
    XCTAssertEqual(code.count, 6)
    try relay("join/" + code)
    tap("Adormecer a aldeia")
    verify(s.buttons["Votos"])
    cap("01-guiao")
    try relay("split")
    tap("Votos")
    cap("02-divergencia")
    try relay("agree")
    cap("03-consenso")
    try relay("lock")
    tap("Lê agora")
    cap("04-bloqueio")
    tapGuide("Concluir e continuar")
    try relay("seer")
    verify(s.buttons["Já li · continuar"])
    cap("05-vidente")
    tapGuide("Já li · continuar")
    verify(s.buttons["Abrir votação"])
    cap("06-amanhecer")
    checkGuide("Eleger a Insígnia")
    checkGuide("Iniciar 3 minutos")
    tapGuide("Abrir votação")
    tapGuide("Encerrar votação")
    verify(s.buttons["Continuar a votação"])
    cap("07-fecho-prematuro")
    tap("Continuar a votação")
    try relay("votes")
    cap("08-contagem")
    tapGuide("Encerrar votação")
    verify(s.buttons["Adormecer a aldeia"])
    cap("09-veredicto")
    checkGuide("Adormecer a aldeia")
    leave()
    try relay("end")
  }
  func verifyVote(_ name: String) {
    // Safari exposes the status text and the player's name as separate nodes.
    verify(s.staticTexts["Voto registado em"])
    verify(s.staticTexts[name])
    XCTAssertEqual(s.switches[name].value as? String, "1")
  }
  func testPlayer() throws {
    start()
    let code = try relay("create")
    tap("Entrar na aldeia")
    let field = s.textFields["Código da aldeia"]
    verify(field)
    usleep(850000)
    field.tap()
    usleep(700000)
    enter(code, in: field)
    let player = s.textFields["Como te chamas?"]
    player.tap()
    usleep(500000)
    enter("Safari", in: player)
    if s.buttons["Done"].exists { s.buttons["Done"].tap() }
    tap("Entrar na aldeia")
    verify(s.buttons["A minha carta"])
    let role = try relay("start")
    cap("10-noite")
    if role == "lobeco" {
      tap("Não atacar nesta noite")
      cap("10b-consenso")
      tap("Confirmar o alvo da alcateia")
    }
    try relay("night")
    if role == "vidente" {
      tap("Marta")
      tap("Rever a minha escolha")
      s.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Confirmar escolha definitiva"))
        .firstMatch.tap()
    }
    try relay("morning")
    cap("11-dia")
    if role == "vidente" {
      tap("Revelar a visão")
      cap("11b-visao")
      tap("Ocultar a visão")
    }
    tap("Revelar a minha carta")
    verify(s.switches["Ocultar a minha carta"])
    usleep(300000)
    cap("12-carta")
    tap("Ocultar a minha carta")
    try relay("open")
    usleep(650000)
    tap("Marta")
    cap("13-escolha")
    tap("Confirmar voto")
    try relay("first")
    verifyVote("Marta")
    cap("14-voto-confirmado")
    tap("Duarte")
    cap("15-alteracao")
    tap("Atualizar voto")
    try relay("second")
    verifyVote("Duarte")
    cap("16-atualizado")
    try relay("close")
    cap("17-veredicto")
    leave()
    try relay("end")
  }
}
