import { _decorator, Button, Component, instantiate, Node, Prefab, UIOpacity, UITransform } from "cc";
import { DEBUG } from "cc/env";
import { BindUI } from "../BindUI";
import { Btn, BtnCallback, BtnNode } from "../BtnMgr";
import { Events } from "../EventMgr";
import { NCountFn, NTime } from "../NMgr";
import { ResLoad } from "../ResMgr";
const { ccclass } = _decorator;

@ccclass("BaseComponent")
export class BaseComponent extends Component {
    private _mData: any = null;

    public set MData(value: any) {
        this._mData = value;
    }

    public get MData() {
        if (!this._mData) this._mData = Object.create(null);
        return this._mData;
    }

    private _bindUis: BindUI[] = null;
    private _countFns: NCountFn[] = null;

    protected _extraChilds: BaseComponent[] = null;

    private _isReseted: boolean = false;

    // _setInit --- onLoad --- start
    protected _setInit(parent: Node, beforeParentCall?: (arg?: any) => void): void {
        this.init();
        beforeParentCall?.(this);
        this.node.setParent(parent);
    }

    protected start(): void {
        this._start();
    }

    protected init(): void {
        this._initView();
        this._initData();
        this._initEvent();
    }

    protected _getUI(node: Node, isDeep: boolean = false): BindUI {
        let bUI = BindUI.Creator(node, isDeep);
        if (!this._bindUis) this._bindUis = [];
        this._bindUis.push(bUI);
        return bUI;
    }

    protected _addTime(
        duration: number,
        loopcall: (dt?: number) => void,
        loopcount?: number,
        endcall?: (dt?: number) => void
    ): number {
        return NTime.addObjTime(this, duration * 1000, loopcall, loopcount, endcall);
    }

    protected _addTimeOnce(duration: number, callback: (dt?: number) => void): number {
        return NTime.addObjTimeOnce(this, duration * 1000, callback);
    }

    protected _removeTime(id: number): number {
        return NTime.removeObjTimeById(this, id);
    }

    protected _removeAllTime() {
        NTime.removeObjTime(this);
    }

    protected _addEventOnce(eName: string, callback: (...args: unknown[]) => void) {
        Events.once(eName, callback, this);
    }

    protected _emit(eName: string, ...args: unknown[]) {
        Events.emit(eName, ...args);
    }

    protected _UIT(node?: Node): UITransform {
        if (!node) node = this.node;
        let transform = node.getComponent(UITransform);
        if (!transform) {
            transform = node.addComponent(UITransform);
        }
        return transform;
    }

    protected _UIO(node?: Node): UIOpacity {
        if (!node) node = this.node;
        let opacity = node.getComponent(UIOpacity);
        if (!opacity) {
            opacity = node.addComponent(UIOpacity);
        }
        return opacity;
    }

    protected _NodeT<T extends Component>(node: Node, comp: new () => T): T {
        return (node.getComponent(comp) as T) || null;
    }

    protected _addClick(node: Node | Button, callback: BtnCallback) {
        Btn.clickBtn(this, node, callback);
    }

    protected _blockBtn(btnNode: BtnNode | BtnNode[]) {
        Btn.blockBtn(this, btnNode);
    }

    protected _unblockBtn(btnNode: BtnNode | BtnNode[]) {
        Btn.unblockBtn(this, btnNode);
    }

    protected _unblockAllBtn() {
        Btn.unblockAllBtn(this);
    }

    protected _addCommonClick(callback: BtnCallback) {
        Btn.setTargetBtnCallback(this, callback);
    }

    protected _getCountFn(count: number, setEndCall?: () => void): NCountFn {
        const countFn = new NCountFn(count);
        countFn.setEndCall(setEndCall);
        if (!this._countFns) this._countFns = [];
        this._countFns.push(countFn);
        return countFn;
    }

    public addEvent(eName: string, callback: (...args: unknown[]) => void) {
        Events.on(eName, callback, this);
    }

    public removeEvent(eName: string, callback: (...args: unknown[]) => void) {
        Events.off(eName, callback, this);
    }

    public resetComponent() {
        this._clearExtraChilds();
        this._removeAllTime();
        Events.clearTarget(this);
        Btn.removeTargetBtnCallback(this);
        this.MData = null;
        this._clearCountFn();
        this._clearUI();
    }

    public addExtraChild(child: BaseComponent): BaseComponent {
        this._extraChilds ??= [];
        const index = this._extraChilds.indexOf(child);
        if (index !== -1) {
            this._extraChilds[index].NodeDestroy();
            this._extraChilds[index] = child;
        } else {
            this._extraChilds.push(child);
        }
        return child;
    }

    public removeExtraChild(child: BaseComponent): boolean {
        const list = this._extraChilds;
        if (!list?.length) return false;
        const index = list.indexOf(child);
        if (index === -1) {
            if (DEBUG) console.warn(`removeExtraChild: child not found`);
            return false;
        }
        if (child.isValid) child.NodeDestroy();
        const last = list.length - 1;
        if (index !== last) list[index] = list[last];
        list.pop();
        return true;
    }

    protected onDestroy(): void {
        if (!this._isReseted) {
            this._isReseted = true;
            this.resetComponent();
        }
        this._onDestroy();
    }

    public NodeDestroy(): void {
        if (!this._isReseted && this.isValid) {
            this._isReseted = true;
            this._destroyBefore();
            this.resetComponent();
        }
        if (this.node?.isValid) {
            this.node.destroy();
            return;
        }
        if (this.isValid) this.destroy();
    }

    protected _clearExtraChilds() {
        if (!this._extraChilds?.length) return;
        for (let i = this._extraChilds.length - 1; i >= 0; i--) {
            this._extraChilds[i].NodeDestroy();
        }
        this._extraChilds = null;
    }

    private _clearCountFn() {
        if (!this._countFns) return;
        for (const countFn of this._countFns) {
            countFn.reset();
            countFn.setEndCall(null);
        }
        this._countFns = null;
    }

    private _clearUI() {
        if (!this._bindUis) return;
        for (const bUI of this._bindUis) {
            bUI.Clear();
        }
        this._bindUis = null;
    }

    public setInit(args?: unknown, args1?: unknown, args2?: unknown): void {
        if (args instanceof Node && !args1 && !args2) {
            this._setInit(args);
        }
    }

    protected _onDestroy() {}

    protected _destroyBefore() {}

    protected _initView() {}

    protected _initData() {}

    protected _initEvent() {}

    protected _start() {}

    public static async asyncCreate<T extends BaseComponent>(
        BName: string,
        PPath: string,
        args: any,
        mData?: any
    ): Promise<T | null> {
        const prefab = await ResLoad.prefab(BName, PPath);
        if (args instanceof Node) {
            if (!args.isValid) {
                if (DEBUG) {
                    console.warn(`asyncCreate BName=${BName} PPath=${PPath} self isNotValid`);
                }
                return Promise.reject(null);
            }
        } else {
            if (!args.parent?.isValid) {
                if (DEBUG) {
                    console.warn(`asyncCreate BName=${BName} PPath=${PPath} parent isNotValid`);
                }
                return Promise.reject(null);
            }
            if (!args.bundleName) {
                args.bundleName = BName;
            }
        }

        const component = instantiate(prefab).getComponent(BaseComponent) as T;
        if (mData) {
            component.MData = Object.assign(Object.create(null), component.MData, mData);
        }
        component.setInit(args);
        return component;
    }

    public static syncCreate<T extends BaseComponent>(pn: Prefab | Node, args: any, mData?: any): T {
        const node = pn instanceof Prefab ? instantiate(pn) : pn;
        const component = node.getComponent(BaseComponent);
        if (mData) {
            component.MData = Object.assign(Object.create(null), component.MData, mData);
        }
        if (!args) return component as T;
        component.setInit(args);
        return component as T;
    }
}
