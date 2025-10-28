import React from 'react';
import type { CalculationInput } from '../types';
import { gasComponents } from '../constants/gasComponents';

interface InputSectionProps {
    input: CalculationInput;
    setInput: React.Dispatch<React.SetStateAction<CalculationInput>>;
    onCalculate: () => void;
    isLoading: boolean;
}

export const InputSection: React.FC<InputSectionProps> = ({ input, setInput, onCalculate, isLoading }) => {

    const handleInputChange = <K extends keyof CalculationInput>(key: K, value: CalculationInput[K]) => {
        setInput(prev => ({ ...prev, [key]: value }));
    };

    const handleCompositionChange = (id: string, value: string) => {
        const numValue = parseFloat(value);
        setInput(prev => ({
            ...prev,
            composition: {
                ...prev.composition,
                [id]: isNaN(numValue) ? 0 : numValue
            }
        }));
    };
    
    const normalizeComposition = () => {
        // FIX: Add explicit types for accumulator and value in reduce to fix calculation errors.
        const total = Object.values(input.composition).reduce((sum: number, val: number) => sum + val, 0);
        if (total === 0 || total === 100) return;

        const normalizedComposition = { ...input.composition };
        for (const key in normalizedComposition) {
            normalizedComposition[key] = (normalizedComposition[key] / total) * 100;
        }
        setInput(prev => ({ ...prev, composition: normalizedComposition }));
    };

    // FIX: Add explicit types for accumulator and value in reduce to fix calculation and display errors.
    const totalComposition = Object.values(input.composition).reduce((sum: number, val: number) => sum + val, 0);

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg h-full flex flex-col">
            <h2 className="text-2xl font-bold mb-6 text-slate-800 border-b pb-4">Input Parameters</h2>

            <div className="space-y-6">
                <div>
                    <label htmlFor="pressure" className="block text-sm font-medium text-slate-700 mb-1">Pressure</label>
                    <div className="flex rounded-md shadow-sm">
                        <input
                            type="number"
                            id="pressure"
                            value={input.pressure}
                            onChange={(e) => handleInputChange('pressure', parseFloat(e.target.value))}
                            className="flex-1 block w-full min-w-0 rounded-none rounded-l-md border-slate-300 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2"
                        />
                        <select
                            value={input.pressureUnit}
                            onChange={(e) => handleInputChange('pressureUnit', e.target.value as 'bara' | 'psia')}
                            className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-slate-300 bg-slate-50 text-slate-500 text-sm"
                        >
                            <option value="bara">bara</option>
                            <option value="psia">psia</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label htmlFor="temperature" className="block text-sm font-medium text-slate-700 mb-1">Temperature</label>
                     <div className="flex rounded-md shadow-sm">
                        <input
                            type="number"
                            id="temperature"
                            value={input.temperature}
                            onChange={(e) => handleInputChange('temperature', parseFloat(e.target.value))}
                            className="flex-1 block w-full min-w-0 rounded-none rounded-l-md border-slate-300 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2"
                        />
                        <select
                             value={input.temperatureUnit}
                             onChange={(e) => handleInputChange('temperatureUnit', e.target.value as 'C' | 'F')}
                            className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-slate-300 bg-slate-50 text-slate-500 text-sm"
                        >
                            <option value="C">°C</option>
                            <option value="F">°F</option>
                        </select>
                    </div>
                </div>

                <div>
                    <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium text-slate-700">Gas Composition (Mole %)</label>
                        <button onClick={normalizeComposition} className="text-xs bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-1 px-2 rounded-md">
                            Normalize
                        </button>
                    </div>
                    <div className="p-4 border rounded-md max-h-60 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 bg-slate-50">
                        {gasComponents.map(comp => (
                            <div key={comp.id}>
                                <label htmlFor={comp.id} className="block text-xs text-slate-600 mb-1">{comp.name}</label>
                                <input
                                    type="number"
                                    id={comp.id}
                                    value={input.composition[comp.id]}
                                    onChange={(e) => handleCompositionChange(comp.id, e.target.value)}
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    className="w-full border-slate-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-1.5"
                                />
                            </div>
                        ))}
                    </div>
                    <div className={`mt-2 text-sm font-medium text-right pr-2 ${totalComposition > 100.01 || totalComposition < 99.99 ? 'text-red-600' : 'text-green-600'}`}>
                        Total: {totalComposition.toFixed(2)}%
                    </div>
                </div>
            </div>

            <div className="mt-auto pt-6">
                <button
                    onClick={onCalculate}
                    disabled={isLoading}
                    className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed"
                >
                    {isLoading ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Calculating...
                        </>
                    ) : 'Calculate Properties'}
                </button>
            </div>
        </div>
    );
};