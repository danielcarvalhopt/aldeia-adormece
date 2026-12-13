import XCTest

// Run against a disposable room. Open the desired URL in Safari before testing.
final class SafariTests: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  func capture(_ name: String) {
    let attachment = XCTAttachment(screenshot: safari.screenshot())
    attachment.name = name
    attachment.lifetime = .keepAlways
    add(attachment)
  }
  func keyboard(_ name: String) {
    let keyboard = safari.keyboards.firstMatch
    let visible = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
      keyboard.exists && keyboard.frame.intersection(self.safari.frame).height > 100
    }, object: nil)
    let result = XCTWaiter.wait(for: [visible], timeout: 6)
    capture(name)
    XCTAssertEqual(result, .completed,
      "No full keyboard visible. Focus the field and use Device Hub → Device → Keyboard → Toggle Software Keyboard.")
  }
  func scrollForm() {
    safari.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.44))
      .press(forDuration: 0.1, thenDragTo: safari.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.18)))
  }
  func leave() {
    safari.buttons["Sair da sala"].tap()
    safari.buttons["Voltar ao início"].tap()
    sleep(1)
  }
  func testNarratorAndPlayerKeyboard() throws {
    continueAfterFailure = false
    safari.activate()
    if safari.buttons["Done"].exists { safari.buttons["Done"].tap() }
    if safari.buttons["Sair da sala"].exists { leave() }
    safari.swipeUp()
    safari.buttons["Quero narrar"].tap()
    let village = safari.textFields["Nome da aldeia"]
    village.tap()
    village.typeText("Safari XCTest")
    keyboard("01-create-keyboard")
    XCTAssertLessThan(village.frame.maxY, safari.buttons["Done"].frame.minY)
    scrollForm()
    capture("02-create-submit-visible")
    safari.buttons["Criar aldeia"].tap()
    XCTAssertTrue(safari.buttons["Bloco de notas"].waitForExistence(timeout: 10))
    let code = safari.buttons.matching(NSPredicate(format: "label MATCHES %@", "[0-9]{6}")).firstMatch.label
    XCTAssertEqual(code.count, 6)
    safari.buttons["Bloco de notas"].tap()
    let notes = safari.textViews["Notas privadas do narrador"]
    notes.tap()
    notes.typeText("Nota escrita no Safari com teclado aberto")
    keyboard("03-narrator-notes-keyboard")
    scrollForm()
    capture("04-save-notes-visible")
    safari.buttons["Guardar notas"].tap()
    XCTAssertTrue(safari.buttons["Notas guardadas"].waitForExistence(timeout: 5))
    // Saving can dismiss the keyboard while Safari still exposes Done.
    // Let the transition finish before attempting a manual dismissal.
    let done = safari.buttons["Done"]
    if !done.waitForNonExistence(timeout: 2) {
      done.tap()
      XCTAssertTrue(done.waitForNonExistence(timeout: 5))
    }
    XCTAssertTrue(safari.buttons["A partida"].waitForExistence(timeout: 5))
    safari.buttons["A partida"].tap()
    safari.buttons["Bloco de notas"].tap()
    XCTAssertEqual(notes.value as? String, "Nota escrita no Safari com teclado aberto")
    capture("05-narrator-notes-saved")
    leave()
    safari.swipeUp()
    safari.buttons["Entrar na aldeia"].tap()
    let room = safari.textFields["Código da aldeia"]
    room.tap()
    room.typeText(code)
    keyboard("06-player-numeric-keyboard")
    let player = safari.textFields["Como te chamas?"]
    player.tap()
    player.typeText("Jogador Safari")
    keyboard("07-player-name-keyboard")
    XCTAssertLessThan(player.frame.maxY, safari.buttons["Done"].frame.minY)
    scrollForm()
    capture("08-join-submit-visible")
    safari.buttons["Entrar na aldeia"].tap()
    XCTAssertTrue(safari.buttons["A minha carta"].waitForExistence(timeout: 10))
    capture("09-player-lobby")
    safari.buttons["Cartas em jogo"].tap()
    let search = safari.textFields["Procurar personagem"]
    search.tap()
    search.typeText("vidente")
    keyboard("10-player-search-keyboard")
    let card = safari.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Vidente")).firstMatch
    XCTAssertTrue(card.exists)
    safari.buttons["Done"].tap()
    card.tap()
    XCTAssertTrue(safari.buttons["Fechar"].waitForExistence(timeout: 5))
    capture("11-player-card-detail")
    safari.buttons["Fechar"].tap()
    safari.buttons["A minha carta"].tap()
    capture("12-player-navigation-restored")
  }
}
