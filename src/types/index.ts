export type ElementType =
  | 'sticky'
  | 'text'
  | 'rect'
  | 'ellipse'
  | 'diamond'
  | 'triangle'
  | 'arrow'
  | 'line'
  | 'image'
  | 'frame';

export type ToolType =
  | 'select'
  | 'hand'
  | 'sticky'
  | 'text'
  | 'rect'
  | 'ellipse'
  | 'diamond'
  | 'triangle'
  | 'arrow'
  | 'line'
  | 'frame'
  | 'connector'
  | 'comment';

export type TextAlign = 'left' | 'center' | 'right';

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  text: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  align: TextAlign;
  textColor: string;
  src?: string;
  locked?: boolean;
  authorId: string;
  createdAt: number;
}

export type ConnectorStyle = 'straight' | 'curved' | 'elbow';

export interface Connector {
  id: string;
  from: string;
  to: string;
  style: ConnectorStyle;
  color: string;
  width: number;
  dashed: boolean;
  startArrow: boolean;
  endArrow: boolean;
  label: string;
}

export interface CommentReply {
  id: string;
  authorId: string;
  text: string;
  createdAt: number;
}

export interface CanvasComment {
  id: string;
  x: number;
  y: number;
  elementId?: string;
  ox?: number;
  oy?: number;
  authorId: string;
  text: string;
  createdAt: number;
  resolved: boolean;
  replies: CommentReply[];
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface CanvasData {
  v: 1;
  elements: CanvasElement[];
  connectors: Connector[];
  comments: CanvasComment[];
  viewport: Viewport | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  color: string;
  bio: string;
  title: string;
  createdAt: number;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  color: string;
  title: string;
  role: 'owner' | 'editor' | 'viewer';
  online: boolean;
}

export interface CanvasMeta {
  id: string;
  name: string;
  folderId: string | null;
  createdAt: number;
  updatedAt: number;
  elementCount: number;
  starred: boolean;
}

export interface Folder {
  id: string;
  name: string;
}

export interface Workspace {
  id: string;
  name: string;
  color: string;
  ownerId: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
  folders: Folder[];
  canvases: CanvasMeta[];
}

export interface ActivityItem {
  id: string;
  workspaceId: string;
  canvasId?: string;
  actorId: string;
  text: string;
  ts: number;
}

export interface AppNotification {
  id: string;
  text: string;
  actorId?: string;
  ts: number;
  read: boolean;
}

export interface Invitation {
  id: string;
  workspaceId: string;
  email: string;
  role: 'editor' | 'viewer';
  status: 'pending' | 'accepted';
  createdAt: number;
}
