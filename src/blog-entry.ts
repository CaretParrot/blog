/**
 * Shape of each blog entry object.
 */
export type BlogEntry = {
    title: string;
    description: string;
    datePublished: string;
    imageURL: string;
    contentURL?: string;
    __content?: string;
    tags: string[];
};
