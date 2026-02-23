class Engine {
    cursorPos = [0, 0];

    constructor() {
        this.model = {
            objects: [],
            activeObj: null,
            viewport: {
                offset: { x: 0, y: 0 },
                scale: 1
            }
        };
    }

    startObj(type, x, y) {
        this.model.activeObj = { 
            type: type,
            tmpData: {
                x1: x,
                y1: y,
                x2: x,
                y2: y
            },
            data: {}
        };
        switch (type) {
            case "stroke": {
                this.model.activeObj.data.points = [{ x, y }];
                break;
            }
        }
    }

    updateObj(x, y) {
        if (this.model.activeObj) {
            this.model.activeObj.tmpData.x2 = x;
            this.model.activeObj.tmpData.y2 = y;
        }
    }

    finishObj() {
        if (this.model.activeObj) {
            delete this.model.activeObj.tmpData;
            this.model.objects.push(this.model.activeObj);
            this.model.activeObj = null;
        }
    }

    processActiveObj() {
        if (this.model.activeObj) {
            const tmpData = this.model.activeObj.tmpData;

            switch (this.model.activeObj.type) {
                case "line": {
                    this.model.activeObj.data = tmpData;
                    break;
                }
                case "rect": {
                    this.model.activeObj.data = {
                        x: tmpData.x1,
                        y: tmpData.y1,
                        w: tmpData.x2 - tmpData.x1,
                        h: tmpData.y2 - tmpData.y1,
                    };
                    break;
                }
                case "ellipse": {
                    this.model.activeObj.data = {
                        center: { x: (tmpData.x1 + tmpData.x2) / 2, y: (tmpData.y1 + tmpData.y2) / 2},
                        rX: Math.abs(tmpData.x2 - tmpData.x1) / 2,
                        rY: Math.abs(tmpData.y2 - tmpData.y1) / 2
                    };
                    break;
                }
                case "stroke": {
                    this.model.activeObj.data.points.push({
                        x: tmpData.x2, 
                        y: tmpData.y2
                    });
                    break;
                }
            }
        }
    }

    update() {
        this.processActiveObj();
    }

    screenToWorld({ x, y }) {
        const s = this.model.viewport.scale;
        const off = this.model.viewport.offset;
        return {
            x: (x - off.x) / s,
            y: (y - off.y) / s
        }
    }

    worldToScreen({ x, y }) {
        const s = this.model.viewport.scale;
        const off = this.model.viewport.offset;
        return {
            x: x * s + off.x,
            y: y * s + off.y 
        }
    }
}
