export interface SchemaValidEntry {
    title: string;
    value: string;
    _id: string
    repeatId?: string;
}

export interface Entry extends SchemaValidEntry {
    isnew?: boolean;
    repeat?: Repeat;
    ocurrencesNumber?: number;
    originalValue?: string;
    originalTitle?: string;
    lightboxes?: Object;
}

export interface SchemaValidDay {
    entries: SchemaValidEntry[];
    date: string;
}

export interface Day {
    entries: Entry[];
    date: string;
}

export type DayOfWeek = 'M' | 'Tu' | 'W' | 'Th' | 'F' | 'Sa' | 'Su';

export interface RepeatPattern {
    pace: 'day' | 'week' | 'month',
    paceSize: number,
    alldays: boolean,
    days: DayOfWeek[];
}

export interface SchemaValidRepeat {
    id: string;
    endDate: string;
    pattern: RepeatPattern;
}

export interface Repeat extends SchemaValidRepeat {
    _endDate?: Date;
}