import http, { AxiosPromise } from 'axios';

export class Preference {

    static _preference: AxiosPromise;

    static getPreference(): AxiosPromise {
        if (!this._preference) this._preference = http.get('/userbook/preference/homeworks');
        return this._preference;
    }

    static setPreference(data: any) {
        return http.put("/userbook/preference/homeworks", data);
    }
}