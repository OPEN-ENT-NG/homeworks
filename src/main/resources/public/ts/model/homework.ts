export interface Entry{
    title: string;
    value: string;
}

export interface Day{
    entries: Entry[];
    date: string;
}