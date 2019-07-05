export interface SchemaValidEntry {
    title: string;
    value: string;
}

export interface Entry extends SchemaValidEntry {
    isnew?: boolean;
}

export interface SchemaValidDay {
    entries: SchemaValidEntry[];
    date: string;
}

export interface Day {
    entries: Entry[];
    date: string;
}