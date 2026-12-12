import { LitElement, html, css } from "lit";
import { customElement, property } from "lit/decorators.js";

@customElement("blog-entry")
export class BlogEntryElement extends LitElement {
    @property({ type: String })
    title: string = "";

    @property({ type: String })
    description: string = "";

    @property({ type: Date })
    datePublished: Date = new Date();

    @property({ type: String })
    imageURL: string = "";

    @property({ type: String })
    contentURL: string = "";

    @property({ type: Array<String> })
    tags: String[] = [];

    static styles = css`
        img {
            width: 100%;
        }

        time {
            font-style: italic;
        }

        .small {
            background-color: var(--element-container);
            width: fit-content;
            font-size: 0.75rem;
            border-radius: var(--base-unit);
            padding: calc(var(--base-unit) / 2);
        }

        div div {
            display: flex;
            gap: var(--base-unit);
            padding: 0;
            margin: 0;
        }

        a {
            display: grid;
            grid: auto / 5fr 1fr;
            cursor: pointer;
            padding: var(--base-unit);
            background-color: var(--container);
            gap: var(--base-unit);
            align-items: center;
            border-radius: var(--base-unit);
        }

        * {
            text-decoration: none;
            color: var(--text);
        }
    `;

    titleTemplate() {
        return html`<h1>${this.title}</h1>`;
    }

    descriptionTemplate() {
        return html`<p class="small">${this.description}</p>`;
    }

    imageTemplate() {
        return html`<img src="${this.imageURL}" />`;
    }

    dateTemplate() {
        return html`
            <time datetime="${this.datePublished}">
                ${this.datePublished.toDateString()}
            </time>
        `;
    }

    tagsTemplate() {
        return html`
            <div>
                ${this.tags.map(
                    (tag) => html`<label class="small">${tag}</label>`
                )}
            </div>
        `;
    }

    render() {
        return html`
            <a href=${this.contentURL}>
                <div>
                    ${this.titleTemplate()} ${this.dateTemplate()}
                    ${this.descriptionTemplate()} ${this.tagsTemplate()}
                </div>

                ${this.imageTemplate()}
            </a>
        `;
    }
}

declare global {
    interface HTMLElementTagNameMap {
        "blog-entry": BlogEntryElement;
    }
}
