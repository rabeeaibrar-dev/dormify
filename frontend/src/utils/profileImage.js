import API from "../services/api";

const defaultAvatar =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#e7a9bb"/><circle cx="50" cy="38" r="18" fill="#fff"/><ellipse cx="50" cy="78" rx="28" ry="20" fill="#fff"/></svg>'
  );

export async function loadMyProfileImage() {
  try {
    const res = await API.get("/profile/picture", { responseType: "blob" });
    return URL.createObjectURL(res.data);
  } catch (err) {
    return defaultAvatar;
  }
}

export { defaultAvatar };
