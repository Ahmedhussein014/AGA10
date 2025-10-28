
import type { GasComponent } from '../types';

export const gasComponents: GasComponent[] = [
    { id: 'methane', name: 'Methane', defaultValue: 87.0 },
    { id: 'nitrogen', name: 'Nitrogen', defaultValue: 4.0 },
    { id: 'carbondioxide', name: 'Carbon Dioxide', defaultValue: 1.0 },
    { id: 'ethane', name: 'Ethane', defaultValue: 6.0 },
    { id: 'propane', name: 'Propane', defaultValue: 1.5 },
    { id: 'isobutane', name: 'iso-Butane', defaultValue: 0.2 },
    { id: 'nbutane', name: 'n-Butane', defaultValue: 0.2 },
    { id: 'isopentane', name: 'iso-Pentane', defaultValue: 0.05 },
    { id: 'npentane', name: 'n-Pentane', defaultValue: 0.05 },
    { id: 'nhexane', name: 'n-Hexane', defaultValue: 0.0 },
    { id: 'nheptane', name: 'n-Heptane', defaultValue: 0.0 },
    { id: 'noctane', name: 'n-Octane', defaultValue: 0.0 },
    { id: 'nnonane', name: 'n-Nonane', defaultValue: 0.0 },
    { id: 'ndecane', name: 'n-Decane', defaultValue: 0.0 },
    { id: 'water', name: 'Water', defaultValue: 0.0 },
    { id: 'hydrogensulfide', name: 'H₂S', defaultValue: 0.0 },
    { id: 'hydrogen', name: 'Hydrogen', defaultValue: 0.0 },
    { id: 'carbonmonoxide', name: 'CO', defaultValue: 0.0 },
    { id: 'oxygen', name: 'Oxygen', defaultValue: 0.0 },
    { id: 'helium', name: 'Helium', defaultValue: 0.0 },
    { id: 'argon', name: 'Argon', defaultValue: 0.0 }
];

export const componentIdToIndexMap: { [key: string]: number } = {
    'methane': 0, 'nitrogen': 1, 'carbondioxide': 2, 'ethane': 3, 'propane': 4,
    'water': 5, 'hydrogensulfide': 6, 'hydrogen': 7, 'carbonmonoxide': 8, 'oxygen': 9,
    'isobutane': 10, 'nbutane': 11, 'isopentane': 12, 'npentane': 13, 'nhexane': 14,
    'nheptane': 15, 'noctane': 16, 'nnonane': 17, 'ndecane': 18, 'helium': 19, 'argon': 20
};
