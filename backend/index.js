// MatAtölye Backend Giriş Noktası (Facade)
// Katmanlar: config/ -> core/ -> repositories/ -> services/ -> index.js
import { authService } from "./services/auth.service.js";
import { userService } from "./services/user.service.js";
import { workspaceService } from "./services/workspace.service.js";
import { homeworkService } from "./services/homework.service.js";
import { feedbackService } from "./services/feedback.service.js";
import { liveService } from "./services/live.service.js";
import { transferService } from "./services/transfer.service.js";
import { roomService } from "./services/room.service.js";

export { ADMIN_EMAIL, SITE_NAME } from "./config/app.config.js";
export { firebaseConfig, isFirebaseConfigured, missingFirebaseKeys } from "./config/firebase.config.js";
export { RTC_CONFIG } from "./config/rtc.config.js";

export {
  authService,
  userService,
  workspaceService,
  homeworkService,
  feedbackService,
  liveService,
  transferService,
  roomService
};

/**
 * Birleşik backend istemci cephesi (Facade).
 * Frontend ekranları doğrudan tek tek servisleri veya mevcut `fb` arayüzünü kullanabilir.
 */
export const fb = {
  ...authService,
  ...userService,
  ...workspaceService,
  ...homeworkService,
  ...feedbackService,
  ...liveService,
  ...transferService,
  ...roomService
};
