import { AudioClip, ResolutionPolicy, Size, gfx, screen, view } from "cc";
import { lsGameData } from "./LSGameData";
import { GAudio } from "./core/game/GAudio";

export namespace GG {
    const urlAlphabet = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";

    export const nanoid = (size = 21) => {
        let id = "";
        let i = size;
        while (i--) {
            id += urlAlphabet[(Math.random() * 64) | 0];
        }
        return id;
    };

    export class webgl {
        static gl(): WebGLRenderingContext | WebGL2RenderingContext {
            return gfx.Device.canvas.getContext("webgl2") || gfx.Device.canvas.getContext("webgl");
        }

        static isASTCSupported(gl?: WebGLRenderingContext | WebGL2RenderingContext) {
            if (!gl) {
                gl = this.gl();
            }
            const ext =
                gl.getExtension("WEBGL_compressed_texture_astc") ||
                gl.getExtension("WEBKIT_WEBGL_compressed_texture_astc") ||
                gl.getExtension("MOZ_WEBGL_compressed_texture_astc");

            if (!ext) {
                return false;
            }

            return true;
        }

        static isPVRTCSupported(gl?: WebGLRenderingContext | WebGL2RenderingContext) {
            if (!gl) {
                gl = this.gl();
            }
            const ext =
                gl.getExtension("WEBGL_compressed_texture_pvrtc") ||
                gl.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");

            if (!ext) {
                return false;
            }
            return true;
        }
    }

    export class clsExtra {
        private static _isSyncInitAudio: boolean = false;
        private static readonly EftVolumeKey = "eftVolume";
        private static readonly BgmVolumeKey = "bgmVolume";

        static syncIsStopAudio(): boolean {
            const isStopAudio = this.getIsStopAudio();
            lsGameData.setIsStopAudio(isStopAudio);
            GAudio.stopAudio(isStopAudio);
            return isStopAudio;
        }

        static getIsStopAudio(): boolean {
            return lsGameData.getIsStopAudio();
        }

        static stopAudio(value: boolean) {
            lsGameData.setIsStopAudio(value);
            GAudio.stopAudio(value);
        }

        static pauseBgm(value: boolean) {
            GAudio.pauseBgm(value);
        }

        static stopBgm(value: boolean) {
            lsGameData.setIsStopBgm(value);
            GAudio.stopBgm(value);
        }

        static syncIsStopBgm(): boolean {
            const isStopBgm = this.getIsStopBgm();
            lsGameData.setIsStopBgm(isStopBgm);
            GAudio.stopBgm(isStopBgm);
            return isStopBgm;
        }

        static getIsStopBgm(): boolean {
            return lsGameData.getIsStopBgm();
        }

        static stopEffect(value: boolean) {
            lsGameData.setIsStopEffect(value);
            GAudio.stopEffect(value);
        }

        static syncIsStopEffect(): boolean {
            const isStopEffect = this.getIsStopEffect();
            lsGameData.setIsStopEffect(isStopEffect);
            GAudio.stopEffect(isStopEffect);
            return isStopEffect;
        }

        static getIsStopEffect(): boolean {
            return lsGameData.getIsStopEffect();
        }

        static setEftVolume(volume: number): void {
            lsGameData.setSaveData(this.EftVolumeKey, volume);
            GAudio.setEffectVolume(volume);
        }

        static setBgmVolume(volume: number): void {
            lsGameData.setSaveData(this.BgmVolumeKey, volume);
            GAudio.setBgmVolume(volume);
        }

        static getEftVolume(): number {
            return lsGameData.getSaveData(this.EftVolumeKey, 1);
        }

        static getBgmVolume(): number {
            return lsGameData.getSaveData(this.BgmVolumeKey, 1);
        }

        static async Bgm(bName: string, pName: string, isLoop: boolean = true): Promise<AudioClip> {
            this.isInitAudio();
            return await GAudio.bgm(bName, pName, isLoop);
        }

        static async Effect(bName: string, pName: string, volume: number = 1): Promise<AudioClip> {
            this.isInitAudio();
            return await GAudio.effect(bName, pName, volume);
        }

        static isInitAudio() {
            if (this._isSyncInitAudio) return;
            this._isSyncInitAudio = true;
            this.syncIsStopAudio();
            this.syncIsStopBgm();
            this.syncIsStopEffect();
        }
    }

    export class canvasExtra {
        static adapt(resolution: Size | number, y?: number): void {
            if (typeof resolution === "number") {
                y = y ?? view.getDesignResolutionSize().height;
                resolution = new Size(resolution, y);
            }
            const resRatio = resolution.width / resolution.height;
            const winSize = screen.windowSize;
            const screenRatio = winSize.width / winSize.height;
            if (screenRatio > resRatio) {
                view.setDesignResolutionSize(resolution.width, resolution.height, ResolutionPolicy.FIXED_HEIGHT);
            } else {
                view.setDesignResolutionSize(resolution.width, resolution.height, ResolutionPolicy.FIXED_WIDTH);
            }
        }
    }
}
