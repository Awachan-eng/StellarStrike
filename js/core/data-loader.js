const DATA_PATH = "./data/";

export const DataLoader = {

  async loadIndex(category) {
    const response = await fetch(
      `${DATA_PATH}${category}/index.json`
    );

    if (!response.ok) {
      throw new Error(`Index not found: ${category}`);
    }

    return await response.json();
  },

  async loadCharacter(id) {
    return this.loadJSON(`characters/${id}.json`);
  },

  async loadEnemy(id) {
    return this.loadJSON(`enemies/${id}.json`);
  },

  async loadQuest(id) {
    return this.loadJSON(`quests/${id}/quest.json`);
  },

  async loadStage(questId, stageId) {
    return this.loadJSON(
      `quests/${questId}/stages/${stageId}.json`
    );
  },

  async loadJSON(path) {
    const response = await fetch(DATA_PATH + path);

    if (!response.ok) {
      throw new Error(`Data not found: ${path}`);
    }

    return await response.json();
  }
};
