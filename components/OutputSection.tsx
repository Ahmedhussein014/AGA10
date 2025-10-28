
import React from 'react';
import type { CalculationResults } from '../types';

interface ResultCardProps {
    label: string;
    value: string | number;
    unit?: string;
}

const ResultCard: React.FC<ResultCardProps> = ({ label, value, unit }) => (
    <div className="bg-slate-100 p-4 rounded-lg shadow-inner text-center">
        <p className="text-sm text-slate-600 font-medium">{label}</p>
        <p className="text-xl sm:text-2xl font-bold text-indigo-600 mt-1">
            {value} <span className="text-base font-normal text-slate-500">{unit}</span>
        </p>
    </div>
);

const SkeletonCard: React.FC = () => (
    <div className="bg-slate-200 p-4 rounded-lg shadow-inner text-center animate-pulse">
        <div className="h-4 bg-slate-300 rounded w-3/4 mx-auto"></div>
        <div className="h-7 bg-slate-300 rounded w-1/2 mx-auto mt-2"></div>
    </div>
);


interface OutputSectionProps {
    results: CalculationResults | null;
    isLoading: boolean;
    error: string | null;
    speedOfSoundUnit: 'm/s' | 'ft/s';
    setSpeedOfSoundUnit: (unit: 'm/s' | 'ft/s') => void;
}

export const OutputSection: React.FC<OutputSectionProps> = ({ results, isLoading, error, speedOfSoundUnit, setSpeedOfSoundUnit }) => {

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
                </div>
            );
        }

        if (error) {
            return (
                <div className="flex flex-col items-center justify-center h-full bg-red-50 text-red-700 p-6 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="font-semibold text-lg">Calculation Error</p>
                    <p className="text-center mt-2">{error}</p>
                </div>
            );
        }

        if (!results) {
            return <div className="text-center p-10 text-slate-500">No results to display.</div>;
        }
        
        const speedOfSound = speedOfSoundUnit === 'm/s' 
            ? results.speedOfSound 
            : results.speedOfSound * 3.28084;


        return (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <ResultCard label="Speed of Sound" value={speedOfSound.toFixed(2)} unit={speedOfSoundUnit} />
                <ResultCard label="Isentropic Exp." value={results.isentropicExponent.toFixed(4)} />
                <ResultCard label="Compressibility (Z)" value={results.compressibility.toFixed(5)} />
                <ResultCard label="Density" value={results.density.toFixed(3)} unit="kg/m³" />
                <ResultCard label="Molecular Weight" value={results.molecularWeight.toFixed(4)} unit="g/mol" />
                <ResultCard label="Molar Density" value={results.molarDensity.toFixed(4)} unit="mol/L" />
                <ResultCard label="Iterations" value={results.iterations} />
                <ResultCard label="Calc. Time" value={results.calculationTime.toFixed(0)} unit="ms" />
            </div>
        );
    }

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg h-full">
            <div className="flex justify-between items-center border-b pb-4 mb-6">
                <h2 className="text-2xl font-bold text-slate-800">Results</h2>
                 <div className="flex items-center space-x-2">
                    <label htmlFor="speedUnit" className="text-sm font-medium text-slate-700">SoS Unit:</label>
                    <select
                        id="speedUnit"
                        value={speedOfSoundUnit}
                        onChange={(e) => setSpeedOfSoundUnit(e.target.value as 'm/s' | 'ft/s')}
                        className="rounded-md border-slate-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-1.5 pr-8"
                    >
                        <option value="m/s">m/s</option>
                        <option value="ft/s">ft/s</option>
                    </select>
                </div>
            </div>
            {renderContent()}
        </div>
    );
};
