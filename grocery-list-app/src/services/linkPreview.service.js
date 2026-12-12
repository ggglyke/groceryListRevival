import http from "../http-common";

class LinkPreviewService {
  // Retourne { data: { success, data: { title, price } } }
  get(url) {
    return http.get("/link-preview", { params: { url }, timeout: 12000 });
  }
}

export default new LinkPreviewService();
