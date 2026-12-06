const fortunes = [
  {
    name: "大吉",
    message: "追い風が吹く日。思いついたことは、まず一歩だけ試してみて。うっかり笑うと福もついてきます。",
    item: "お気に入りの万年筆",
    color: "若葉色 #78A66A",
    hex: "#78A66A"
  },
  {
    name: "中吉",
    message: "いつもの景色に小さな発見がありそう。急がず歩けば、いい知らせも追いついてきます。",
    item: "温かいほうじ茶",
    color: "琥珀色 #C28A45",
    hex: "#C28A45"
  },
  {
    name: "小吉",
    message: "ささやかな親切が、思った以上に心をぽかぽかに。今日は自分にも甘めの採点でどうぞ。",
    item: "焼きたてのどら焼き",
    color: "桜色 #D99AA2",
    hex: "#D99AA2"
  },
  {
    name: "吉",
    message: "肩の力を抜くほど、物事はちょうどよく進みます。探し物は、たぶん最後に見た場所に。",
    item: "小さなハンカチ",
    color: "空色 #78A9C8",
    hex: "#78A9C8"
  },
  {
    name: "末吉",
    message: "ゆっくり育つ運気の日。返事を急がず、お茶を一口飲んでから考えるとうまくいきそう。",
    item: "読みかけの本",
    color: "藤色 #9988B8",
    hex: "#9988B8"
  },
  {
    name: "凶",
    message: "今日は慎重さが頼もしい味方。靴ひもを結び直すくらいの余裕が、思わぬ幸運を呼びます。",
    item: "お気に入りの靴下",
    color: "深緑色 #557B68",
    hex: "#557B68"
  }
];

const drawArea = document.querySelector("#fortune-draw");
const drawButton = document.querySelector("#draw-button");
const retryButton = document.querySelector("#retry-button");
const crest = document.querySelector(".crest");
const result = document.querySelector("#result");

function drawFortune() {
  drawButton.disabled = true;
  crest.classList.remove("is-shaking");
  void crest.offsetWidth;
  crest.classList.add("is-shaking");

  window.setTimeout(() => {
    const fortune = fortunes[Math.floor(Math.random() * fortunes.length)];
    document.querySelector("#fortune-name").textContent = fortune.name;
    document.querySelector("#fortune-message").textContent = fortune.message;
    document.querySelector("#lucky-item").textContent = fortune.item;
    document.querySelector("#lucky-color").textContent = fortune.color;
    document.querySelector("#color-swatch").style.backgroundColor = fortune.hex;

    drawArea.hidden = true;
    result.hidden = false;
    retryButton.focus();
  }, 800);
}

drawButton.addEventListener("click", drawFortune);

retryButton.addEventListener("click", () => {
  result.hidden = true;
  drawArea.hidden = false;
  drawButton.disabled = false;
  crest.classList.remove("is-shaking");
  drawButton.focus();
});
