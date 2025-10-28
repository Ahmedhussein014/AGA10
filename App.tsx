
import React, { useState, useEffect, useCallback } from 'react';
import { InputSection } from './components/InputSection';
import { OutputSection } from './components/OutputSection';
import { calculateAGA10Properties } from './services/calculationService';
import type { GasComposition, CalculationInput, CalculationResults } from './types';
import { gasComponents } from './constants/gasComponents';

const initialComposition: GasComposition = gasComponents.reduce((acc, comp) => {
    acc[comp.id] = comp.defaultValue;
    return acc;
}, {} as GasComposition);


function App() {
    const [input, setInput] = useState<CalculationInput>({
        pressure: 50,
        pressureUnit: 'bara',
        temperature: 15,
        temperatureUnit: 'C',
        composition: initialComposition,
    });
    const [results, setResults] = useState<CalculationResults | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [speedOfSoundUnit, setSpeedOfSoundUnit] = useState<'m/s' | 'ft/s'>('m/s');

    const handleCalculation = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            // Use a worker or a timeout to prevent UI freeze, for now, direct call
            const calculatedResults = await calculateAGA10Properties(input);
            setResults(calculatedResults);
        } catch (e) {
            if (e instanceof Error) {
                setError(e.message);
            } else {
                setError('An unknown error occurred during calculation.');
            }
            setResults(null);
        } finally {
            setIsLoading(false);
        }
    }, [input]);

    useEffect(() => {
        handleCalculation();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="min-h-screen bg-slate-100 text-slate-800 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="text-center mb-8">
                    <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                        Natural Gas Properties Calculator
                    </h1>
                    <p className="text-lg text-slate-600 mt-2">
                        Based on the AGA10-2003 Standard
                    </p>
                </header>

                <main className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                    <div className="lg:col-span-2">
                        <InputSection
                            input={input}
                            setInput={setInput}
                            onCalculate={handleCalculation}
                            isLoading={isLoading}
                        />
                    </div>
                    <div className="lg:col-span-3">
                        <OutputSection
                            results={results}
                            isLoading={isLoading}
                            error={error}
                            speedOfSoundUnit={speedOfSoundUnit}
                            setSpeedOfSoundUnit={setSpeedOfSoundUnit}
                        />
                    </div>
                </main>

                <footer className="text-center mt-12 text-slate-500 text-sm">
                    <p>
                        This calculator provides results based on the AGA10-2003 standard.
                    </p>
                    <p>
                        For critical applications, always verify results with certified engineering software.
                    </p>
                </footer>
            </div>
        </div>
    );
}

export default App;
