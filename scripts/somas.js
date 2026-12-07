export const Somas = {
    somas: await window.api.loadSomas(),
    totalCount: this.somas.lenth,
};
