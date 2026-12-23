/**
 * Shape of each blog entry object.
 */
export type BlogEntry = {
    title: string;
    description: string;
    datePublished: string;
    imageURL: string;
    contentURL: string;
    tags: string[];
};

export type BlogMetadata = {
    title: string;
    description: string;
    datePublished: string;
    imageURL: string;
    __content: string;
    tags: string[];
};
