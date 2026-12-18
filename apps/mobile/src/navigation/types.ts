/**
 * Mafia: After Dark - Navigation Types
 * Type-safe navigation parameter definitions
 */

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Home: undefined;
  CreateRoom: undefined;
  JoinRoom: { roomCode?: string } | undefined;
  Lobby: { roomCode: string };
  GameModeSelection: { roomCode?: string; isHost: boolean };
  RoleConfiguration: { roomCode: string };
  RoleReveal: { roleId: string; canSkip: boolean; onRevealComplete?: () => void };
  Gameplay: undefined;
  Results: { matchData: any };
  Profile: undefined;
  Settings: undefined;
  RoleLibrary: undefined;
  Achievements: undefined;
  MatchHistory: undefined;
  HowToPlay: undefined;
  MatchDetail: { matchId: string };
  RoleDetail: { roleId: string };
  IconDiagnostic: undefined;
};

export type AuthStackParamList = {
  NicknameEntry: undefined;
  AvatarSelection: undefined;
  LanguageSelection: undefined;
};

export type GameTabParamList = {
  HomeTab: undefined;
  RoleLibraryTab: undefined;
  ProfileTab: undefined;
  SettingsTab: undefined;
};

export type ModalParamList = {
  RoomCodeInput: { onJoin: (code: string) => void };
  QRScanner: { onScan: (code: string) => void };
  ShareInvite: { roomCode: string; roomName: string };
  PlayerAction: { playerId: string; actions: string[] };
  ConfirmAction: { title: string; message: string; onConfirm: () => void };
  SettingsPanel: { section: string };
  RoleInfo: { roleId: string };
  AchievementDetail: { achievementId: string };
  MatchSummary: { matchData: any };
  LeaveRoomConfirm: { onConfirm: () => void };
  DisconnectOverlay: { reconnecting: boolean };
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}