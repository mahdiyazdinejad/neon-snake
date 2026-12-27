
export class Snake {
    constructor(color = "#ffffff") {
        this.body = [
            { x: 400, y: 300 },
            { x: 375, y: 300 },
            { x: 350, y: 300 },
            { x: 325, y: 300 }
        ];

        this.direction = { x: 25, y: 0 };
        this.color = color;
        this.size = 23;
    }

    move(grow = false) {
        const head = this.body[0];

        const newX = 25 + (head.x + this.direction.x - 25 + 750) % 750;
        const newY = 75 + (head.y + this.direction.y - 75 + 500) % 500;

        const newHead = {
            x: newX,
            y: newY
        };

        this.body.unshift(newHead);

        if (!grow) {
            this.body.pop();
        }
    }

    draw(ctx) {
        // Draw snake body
        for (const segment of this.body.slice(1)) {
            ctx.beginPath();
            ctx.arc(
                segment.x + 12,
                segment.y + 12,
                11,
                0,
                Math.PI * 2
            );
            ctx.fillStyle = this.color;
            ctx.fill();
        }

        // Draw snake head
        const head = this.body[0];

        ctx.beginPath();
        ctx.arc(
            head.x + 12,
            head.y + 12,
            13,
            0,
            Math.PI * 2
        );
        ctx.fillStyle = this.color;
        ctx.fill();

        // Draw eyes
        ctx.fillStyle = "#000000";

        ctx.beginPath();
        ctx.arc(head.x + 17, head.y + 8, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(head.x + 17, head.y + 17, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}
