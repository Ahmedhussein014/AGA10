
export interface GasComponent {
    id: string;
    name: string;
    defaultValue: number;
}

export type GasComposition = {
    [key: string]: number;
};

export interface CalculationInput {
    pressure: number;
    pressureUnit: 'bara' | 'psia';
    temperature: number;
    temperatureUnit: 'C' | 'F';
    composition: GasComposition;
}

export interface CalculationResults {
    molecularWeight: number;
    compressibility: number;
    density: number;
    molarDensity: number;
    speedOfSound: number; // in m/s
    isentropicExponent: number;
    iterations: number;
    calculationTime: number;
}
