const DATA_PATH = "./data/";

export const DataLoader = {

  // 一覧ファイルを読み込む
  async loadIndex(category) {
    const response = await fetch(
      `${DATA_PATH}${category}/index.json`
    );

    if (!response.ok) {
      throw new Error(`Index not found: ${category}`);
    }

    return await response.json();
  },

  // キャラクターを読み込む
  async loadCharacter(id) {
    return this.loadJSON(`characters/${id}.json`);
  },

  // 敵を読み込む
  async loadEnemy(id) {
    return this.loadJSON(`enemies/${id}.json`);
  },

  // クエスト情報を読み込む
  async loadQuest(id) {
    return this.loadJSON(`quests/${id}/quest.json`);
  },

  // ステージを読み込む
  async loadStage(questId, stageId) {
    return this.loadJSON(
      `quests/${questId}/stages/${stageId}.json`
    );
  },

  // 共通読み込み処理
  async loadJSON(path) {
    const response = await fetch(DATA_PATH + path);

    if (!response.ok) {
      throw new Error(`Data not found: ${path}`);
    }

    return await response.json();
  }
};
