export interface Entry{
    title: string;
    value: string;
    isnew?:boolean
}

export interface Day{
    entries: Entry[];
    date: string;
}