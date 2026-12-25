/** Everything the app needs from the device. Swap these for Capacitor / Expo modules when porting to iOS. */
export interface Storage { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void>; remove(k: string): Promise<void> }
export interface Camera { pick(source: 'camera' | 'library'): Promise<string | null> }
export interface Sharing { share(p: { title: string; text: string; image: Blob; filename: string }): Promise<'shared' | 'saved' | 'cancelled' | 'unavailable'> }
export interface Haptics { tap(): void; snap(): void; success(): void }
