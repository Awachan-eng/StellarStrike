export const Screen = {
  show(message) {
    const game = document.getElementById("game");

    if (game) {
      game.innerHTML = `<p>${message}</p>`;
    }
  }
};
