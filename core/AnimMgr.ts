import { Component, Node, sp, Sprite, SpriteFrame, tween, Tween } from "cc";
import { NTime } from "./NMgr";

export namespace AnimSp {
    type PlayOpt = {
        skeleton: sp.Skeleton | Node;
        animName?: string;
        loopcount?: number;
        timeScale?: number;
        premultipliedAlpha?: boolean;
        isNullData?: boolean;
        oneEndCallBack?: (spSkeleton?: sp.Skeleton) => void;
        endCallBack?: (spSkeleton?: sp.Skeleton) => void;
    };

    type ConsecutiveOpt = {
        animName: string;
        loopcount?: number;
        timeScale?: number;
        premultipliedAlpha?: boolean;
    };

    const isValid = (spSkeleton: sp.Skeleton): boolean => {
        let isValid = spSkeleton && spSkeleton.isValid;
        if (!isValid) console.warn("spSkeleton不可以用");
        return isValid;
    };

    export const stop = (spSkeleton: sp.Skeleton | Node): boolean => {
        if (spSkeleton instanceof Node) {
            spSkeleton = spSkeleton.getComponent(sp.Skeleton);
        }
        if (!isValid(spSkeleton)) return false;
        spSkeleton.loop = false;
        spSkeleton.paused = true;
        spSkeleton.setEndListener(null);
        spSkeleton.setCompleteListener(null);
        return true;
    };

    export const play = (
        spSkeleton: sp.Skeleton | Node | PlayOpt,
        animName?: string,
        loopcount?: number,
        endCallBack?: (spSkeleton?: sp.Skeleton) => void,
        timeScale?: number,
        premultipliedAlpha?: boolean,
        oneEndCallBack?: (spSkeleton?: sp.Skeleton) => void,
        isNullData?: boolean
    ): sp.spine.Animation => {
        if (!(spSkeleton instanceof Node) && typeof spSkeleton === "object" && "skeleton" in spSkeleton) {
            const opt = spSkeleton as PlayOpt;
            spSkeleton = opt.skeleton;
            animName = opt.animName ?? animName;
            loopcount = opt.loopcount ?? loopcount;
            endCallBack = opt.endCallBack ?? endCallBack;
            timeScale = opt.timeScale ?? timeScale;
            premultipliedAlpha = opt.premultipliedAlpha ?? premultipliedAlpha;
            oneEndCallBack = opt.oneEndCallBack ?? oneEndCallBack;
            isNullData = opt.isNullData ?? isNullData;
        }

        if (spSkeleton instanceof Node) {
            spSkeleton = spSkeleton.getComponent(sp.Skeleton);
            if (!spSkeleton) {
                console.warn("组件不存在");
                return;
            }
        }
        if (!isValid(spSkeleton)) return;

        if (!animName) {
            console.warn("animName不能为空");
            return;
        }

        loopcount ??= 0;
        timeScale ??= 1;
        premultipliedAlpha ??= false;
        isNullData ??= true;

        spSkeleton.timeScale = timeScale;
        const fAnimation = spSkeleton.findAnimation(animName);
        if (!fAnimation) {
            stop(spSkeleton);
            endCallBack?.(spSkeleton);
            return null;
        }
        spSkeleton.premultipliedAlpha = premultipliedAlpha;
        spSkeleton.loop = true;
        spSkeleton.paused = false;
        spSkeleton.setAnimation(0, animName);
        if (loopcount > 0) {
            const tempSpSkeleton = spSkeleton;
            spSkeleton.setCompleteListener(() => {
                if (--loopcount <= 0) {
                    if (isNullData) {
                        tempSpSkeleton.skeletonData = null;
                    }
                    stop(tempSpSkeleton);
                    endCallBack?.(tempSpSkeleton);
                } else {
                    oneEndCallBack?.(tempSpSkeleton);
                }
            });
        }
        return fAnimation;
    };

    export const playSeq = (
        skeleton: sp.Skeleton | Node,
        opts: ConsecutiveOpt[],
        endCallBack?: (spSkeleton?: sp.Skeleton) => void
    ): void => {
        let index = 0;
        const playNext = (spSkeleton?: sp.Skeleton) => {
            const opt = opts[index++];
            if (!opt) {
                endCallBack?.(spSkeleton);
                return;
            }
            const loopcount = opt.loopcount ?? 1;
            if (!(loopcount > 0)) {
                console.warn("loopcount不能为0", opt.animName);
                playNext(spSkeleton);
                return;
            }
            play({
                skeleton,
                loopcount,
                animName: opt.animName,
                timeScale: opt.timeScale,
                premultipliedAlpha: opt.premultipliedAlpha ?? false,
                isNullData: false,
                endCallBack: playNext
            });
        };
        playNext();
    };

    export const cSpData = (
        spSkeleton: sp.Skeleton,
        sdata: sp.SkeletonData,
        animName: string = null,
        loopcount: number = 0,
        endCallBack: (spSkeleton?: sp.Skeleton) => void = null,
        timeScale: number = 1,
        premultipliedAlpha: boolean = false
    ): sp.spine.Animation => {
        if (!isValid(spSkeleton)) return;
        if (!sdata) {
            endCallBack?.(spSkeleton);
            console.error("sdata不能为空");
            return;
        }
        spSkeleton.skeletonData = sdata;
        if (!animName) return;
        return play(spSkeleton, animName, loopcount, endCallBack, timeScale, premultipliedAlpha);
    };
}

export namespace AnimTw {
    export const backIn = (overshoot: number = 1.70158) => {
        return (k: number) => {
            return k * k * ((overshoot + 1) * k - overshoot);
        };
    };

    export const backOut = (overshoot: number = 1.70158) => {
        return (k: number) => {
            k = k - 1;
            return 1 + k * k * ((overshoot + 1) * k + overshoot);
        };
    };

    export const targetTw = new Map<Component, Tween[]>();

    export const addTgTw = <T1 extends Component, T2 extends object = any>(
        target: T1,
        target2?: T2 | Tween<T2>
    ): Tween<T2> => {
        let tws = targetTw.get(target);
        if (!tws) {
            tws = [];
            targetTw.set(target, tws);
        }
        const ttw = target2 ? (target2 instanceof Tween ? target2 : tween(target2)) : tween();
        tws.push(ttw);
        return ttw;
    };

    export const delTgTw = <T extends Component>(target: T, tw?: Tween | object): void => {
        const tws = targetTw.get(target);
        if (!tws?.length) return;

        if (!tw) {
            tws.forEach((tween) => {
                tween.stop();
            });
            targetTw.delete(target);
            return;
        }

        const index = tw instanceof Tween ? tws.indexOf(tw) : tws.findIndex((t) => t.getTarget() === tw);
        if (index !== -1) {
            tws.splice(index, 1)[0].stop();
            if (tws.length === 0) {
                targetTw.delete(target);
            }
        }
    };
}

export namespace AnimFa {
    const compAnimStateMap = new Map<
        Sprite,
        {
            frames: SpriteFrame[];
            loopcount: number;
            frameTime: number;
            defFrameIndex: number;
            startFrameIndex: number;
            isReverse: boolean;
            curCount: number;
            allCount: number;
            endCallBack?: (comp: Sprite) => void; //所有循环结束回调
            oneEndCallBack?: (comp?: Sprite) => void; //一次循环后回调，无限循环不调用
            frameCallBack?: (comp: Sprite, frameIndex: number) => void; //每帧回调
        }
    >();

    const globalFrameCache = new Map<string, number>();

    let componentCleanupMap = new WeakMap<Sprite, () => void>();

    const getFrameNumber = (name: string): number => {
        if (globalFrameCache.has(name)) {
            return globalFrameCache.get(name);
        }
        const match = name.match(/\d+(?=\D*$)/);
        if (!match) {
            console.warn(`Invalid frame name format: ${name}`);
            return 0;
        }
        const num = parseInt(match[0]);
        if (isNaN(num)) {
            console.warn(`Failed to parse number from: ${name}`);
            return 0;
        }
        globalFrameCache.set(name, num);
        return num;
    };

    const playNextFrame = (comp: Sprite): void => {
        const state = compAnimStateMap.get(comp);
        if (!state || !comp?.isValid) {
            compAnimStateMap.delete(comp);
            NTime.removeObjTime(comp);
            return;
        }

        const {
            frames,
            loopcount,
            startFrameIndex,
            isReverse,
            curCount,
            allCount,
            endCallBack,
            oneEndCallBack,
            frameCallBack
        } = state;

        state.curCount = isReverse ? curCount - 1 : curCount + 1;
        const isCycleEnd = isReverse ? state.curCount < 0 : state.curCount >= allCount;

        if (isCycleEnd) {
            if (loopcount > 0) {
                state.loopcount = loopcount - 1;
                if (state.loopcount <= 0) {
                    compAnimStateMap.delete(comp);
                    NTime.removeObjTime(comp);
                    endCallBack?.(comp);
                    return;
                } else {
                    state.curCount = startFrameIndex;
                    comp.spriteFrame = frames[state.curCount];
                    frameCallBack?.(comp, state.curCount);
                    oneEndCallBack?.(comp);
                }
            } else {
                state.curCount = startFrameIndex;
                comp.spriteFrame = frames[state.curCount];
                frameCallBack?.(comp, state.curCount);
            }
        } else {
            comp.spriteFrame = frames[state.curCount];
            frameCallBack?.(comp, state.curCount);
        }
    };

    // 例如：repeatFrames为_rf
    // 规则1:xxx9_rf(10,11,19,30)命名的文件，表示第9帧，第10,11,19,30帧共用当前同一帧，文件排序时按xxx9排序
    // 规则2:xxx9_rf(10-19)命名的文件，表示第9帧，第10到第19帧共用当前同一帧，文件排序时按xxx9排序
    export const play = (opt: {
        comp: Sprite | Node;
        frames: SpriteFrame[];
        loopcount?: number;
        frameTime?: number;
        defFrameIndex?: number;
        isReverse?: boolean;
        repeatFrames?: string;
        endCallBack?: (comp: Sprite) => void;
        oneEndCallBack?: (comp?: Sprite) => void;
        frameCallBack?: (comp: Sprite, frameIndex: number) => void;
    }): void => {
        let {
            comp,
            frames,
            loopcount = 0,
            frameTime = 0.1,
            defFrameIndex = 0,
            isReverse = false,
            repeatFrames = null,
            endCallBack = null,
            oneEndCallBack = null,
            frameCallBack = null
        } = opt;

        if (comp instanceof Node) {
            comp = comp.getComponent(Sprite);
        }

        if (!comp?.isValid) {
            console.warn("Sprite组件无效");
            return;
        }

        if (!frames || frames.length === 0) {
            console.warn("frames数组不能为空");
            return;
        }

        if (frameTime <= 0) {
            console.warn("frameTime必须大于0");
            frameTime = 0.1;
        }

        stop(comp);

        if (!componentCleanupMap.has(comp)) {
            const spriteComp = comp;
            const cleanup = () => {
                const state = compAnimStateMap.get(spriteComp);
                if (state) {
                    state.endCallBack = null;
                    state.oneEndCallBack = null;
                    state.frameCallBack = null;
                }

                compAnimStateMap.delete(spriteComp);
                NTime.removeObjTime(spriteComp);
                componentCleanupMap.delete(spriteComp);
            };

            componentCleanupMap.set(comp, cleanup);
            comp.node.on(Node.EventType.NODE_DESTROYED, cleanup);
        }

        let sortedFrames: SpriteFrame[] = [];
        if (repeatFrames) {
            const framePairs: { index: number; frame: SpriteFrame }[] = [];
            frames.forEach((frame) => {
                const name = frame.name;
                const rfIndex = name.indexOf(repeatFrames + "(");
                if (rfIndex !== -1 && name.endsWith(")")) {
                    const baseName = name.substring(0, rfIndex);
                    const repeatContent = name.substring(rfIndex + repeatFrames.length + 1, name.length - 1);
                    const baseIndex = getFrameNumber(baseName);
                    framePairs.push({ index: baseIndex, frame });

                    const parts = repeatContent.split(",");
                    parts.forEach((part) => {
                        const trimmedPart = part.trim();
                        if (trimmedPart.includes("-")) {
                            const range = trimmedPart.split("-");
                            const start = parseInt(range[0]);
                            const end = parseInt(range[1]);
                            if (!isNaN(start) && !isNaN(end)) {
                                for (let i = start; i <= end; i++) {
                                    framePairs.push({ index: i, frame });
                                }
                            }
                        } else {
                            const index = parseInt(trimmedPart);
                            if (!isNaN(index)) {
                                framePairs.push({ index, frame });
                            }
                        }
                    });
                } else {
                    framePairs.push({ index: getFrameNumber(name), frame });
                }
            });
            framePairs.sort((a, b) => a.index - b.index);
            sortedFrames = framePairs.map((p) => p.frame);
        } else {
            sortedFrames = [...frames].sort((a, b) => {
                return getFrameNumber(a.name) - getFrameNumber(b.name);
            });
        }

        const allCount = sortedFrames.length;
        const startFrameIndex =
            isReverse && defFrameIndex === 0 ? allCount - 1 : Math.max(0, Math.min(defFrameIndex, allCount - 1));
        const curCount = startFrameIndex;

        compAnimStateMap.set(comp, {
            frames: sortedFrames,
            loopcount,
            frameTime,
            defFrameIndex,
            startFrameIndex,
            isReverse,
            curCount,
            allCount,
            endCallBack,
            oneEndCallBack,
            frameCallBack
        });

        comp.spriteFrame = sortedFrames[curCount];
        frameCallBack?.(comp, curCount);

        if (comp?.isValid) {
            const tempComp = comp;
            NTime.addObjTime(tempComp, frameTime * 1000, () => playNextFrame(tempComp));
        } else {
            compAnimStateMap.delete(comp);
        }
    };

    export const stop = (comp: Sprite | Node): void => {
        if (comp instanceof Node) {
            comp = comp.getComponent(Sprite);
        }
        if (!comp?.isValid) return;

        compAnimStateMap.delete(comp);
        NTime.removeObjTime(comp);
        const cleanup = componentCleanupMap.get(comp);
        if (cleanup) {
            comp.node.off(Node.EventType.NODE_DESTROYED, cleanup);
            componentCleanupMap.delete(comp);
        }
    };

    export const stopAll = (): void => {
        compAnimStateMap.forEach((_, comp) => {
            NTime.removeObjTime(comp);
            const cleanup = componentCleanupMap.get(comp);
            if (cleanup) {
                comp.node.off(Node.EventType.NODE_DESTROYED, cleanup);
            }
        });
        compAnimStateMap.clear();
        componentCleanupMap = new WeakMap<Sprite, () => void>();
    };
}
