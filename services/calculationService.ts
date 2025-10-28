
import { AGA10_CONSTANTS } from '../constants/aga10Constants';
import { componentIdToIndexMap, gasComponents } from '../constants/gasComponents';
import type { CalculationInput, CalculationResults, GasComposition } from '../types';

export function calculateAGA10Properties(input: CalculationInput): Promise<CalculationResults> {
    return new Promise((resolve, reject) => {
        try {
            const startTime = performance.now();

            // 1. Convert units
            const T = input.temperatureUnit === 'C' ? input.temperature + 273.15 : (input.temperature - 32) * 5/9 + 273.15;
            const P = input.pressureUnit === 'bara' ? input.pressure * 0.1 : input.pressure * (0.1 / (10**5 / 6894.757293168361));

            // 2. Normalize mole fractions
            const totalComp = Object.values(input.composition).reduce((sum, v) => sum + v, 0);
            if (totalComp === 0) {
                throw new Error("Total gas composition cannot be zero.");
            }
            const MoleFracArr = new Array(21).fill(0);
            gasComponents.forEach(comp => {
                const index = componentIdToIndexMap[comp.id];
                MoleFracArr[index] = (input.composition[comp.id] || 0) / totalComp;
            });

            // 3. Molecular Weight
            let MolecularWeight = 0;
            for (let m = 0; m < 21; m++) {
                MolecularWeight += MoleFracArr[m] * AGA10_CONSTANTS.MW[m];
            }

            // 4. Mixture Parameters (K1, U1, G1, Q1, F1)
            let K1_sq_sum = 0.0, U1_sq_sum = 0.0, G1 = 0.0, Q1 = 0.0, F1 = 0.0;
            for (let i = 0; i < 21; i++) {
                K1_sq_sum += MoleFracArr[i] * (AGA10_CONSTANTS.KI[i] ** 2.5);
                U1_sq_sum += MoleFracArr[i] * (AGA10_CONSTANTS.EI[i] ** 2.5);
                G1 += MoleFracArr[i] * AGA10_CONSTANTS.GI[i];
                Q1 += MoleFracArr[i] * AGA10_CONSTANTS.QI[i];
                F1 += MoleFracArr[i] * MoleFracArr[i] * AGA10_CONSTANTS.FI[i];
            }
            let K1_sq = K1_sq_sum ** 2;
            let U1_sq = U1_sq_sum ** 2;

            for (let i = 0; i < 20; i++) {
                for (let j = i + 1; j < 21; j++) {
                    const MoleFracIJ = MoleFracArr[i] * MoleFracArr[j];
                    if (MoleFracIJ !== 0) {
                        K1_sq += 2.0 * MoleFracIJ * ((AGA10_CONSTANTS.KIJ[i][j] ** 5.0) - 1.0) * ((AGA10_CONSTANTS.KI[i] * AGA10_CONSTANTS.KI[j]) ** 2.5);
                        U1_sq += 2.0 * MoleFracIJ * ((AGA10_CONSTANTS.UIJ[i][j] ** 5.0) - 1.0) * ((AGA10_CONSTANTS.EI[i] * AGA10_CONSTANTS.EI[j]) ** 2.5);
                        G1 += MoleFracIJ * (AGA10_CONSTANTS.GIJ[i][j] - 1.0) * (AGA10_CONSTANTS.GI[i] + AGA10_CONSTANTS.GI[j]);
                    }
                }
            }
            const K1 = K1_sq ** 0.2;
            const U1 = U1_sq ** 0.2;
            
            // 5. BI Parameters
            const BI = new Array(18).fill(0);
            for (let i = 0; i < 21; i++) {
                for (let j = i; j < 21; j++) {
                    let MoleFracIJ = MoleFracArr[i] * MoleFracArr[j];
                    if (MoleFracIJ !== 0) {
                        if (i !== j) MoleFracIJ *= 2;
                        
                        const EIJ0 = AGA10_CONSTANTS.EIJ[i][j] * ((AGA10_CONSTANTS.EI[i] * AGA10_CONSTANTS.EI[j]) ** 0.5);
                        const GIJ0 = AGA10_CONSTANTS.GIJ[i][j] * ((AGA10_CONSTANTS.GI[i] + AGA10_CONSTANTS.GI[j]) / 2.0);

                        for (let n = 0; n < 18; n++) {
                            const BN = ((GIJ0 + 1.0 - AGA10_CONSTANTS.G[n]) ** AGA10_CONSTANTS.G[n]) *
                                       ((AGA10_CONSTANTS.QI[i] * AGA10_CONSTANTS.QI[j] + 1.0 - AGA10_CONSTANTS.Q[n]) ** AGA10_CONSTANTS.Q[n]) *
                                       (((AGA10_CONSTANTS.FI[i] * AGA10_CONSTANTS.FI[j]) ** 0.5 + 1.0 - AGA10_CONSTANTS.F[n]) ** AGA10_CONSTANTS.F[n]) *
                                       ((AGA10_CONSTANTS.SI[i] * AGA10_CONSTANTS.SI[j] + 1.0 - AGA10_CONSTANTS.S[n]) ** AGA10_CONSTANTS.S[n]) *
                                       ((AGA10_CONSTANTS.WI[i] * AGA10_CONSTANTS.WI[j] + 1.0 - AGA10_CONSTANTS.W[n]) ** AGA10_CONSTANTS.W[n]);
                            BI[n] += AGA10_CONSTANTS.A[n] * MoleFracIJ * (EIJ0 ** AGA10_CONSTANTS.U[n]) * ((AGA10_CONSTANTS.KI[i] * AGA10_CONSTANTS.KI[j]) ** 1.5) * BN;
                        }
                    }
                }
            }

            // 6. CNS Parameters
            const CNS = new Array(58).fill(0);
            for (let n = 12; n < 58; n++) {
                 CNS[n] = ((G1 + 1.0 - AGA10_CONSTANTS.G[n]) ** AGA10_CONSTANTS.G[n]) * 
                          ((Q1*Q1 + 1.0 - AGA10_CONSTANTS.Q[n]) ** AGA10_CONSTANTS.Q[n]) *
                          ((F1 + 1.0 - AGA10_CONSTANTS.F[n]) ** AGA10_CONSTANTS.F[n]) * 
                          AGA10_CONSTANTS.A[n] * (U1 ** AGA10_CONSTANTS.U[n]);
            }
            
            // 7. Iterative Density Calculation
            const { Xr, iterations } = solveForDensity(P, T, BI, CNS, K1);
            const Z = P / (Xr * 8.31451e-3 * T);
            const D = Xr * MolecularWeight;

            // 8. Heat Capacities, SoS, Isentropic Exponent
            const { Cp, Cv } = calculateHeatCapacities(T, Xr, BI, CNS, K1, MoleFracArr, MolecularWeight);
            const dZdD = calculate_dZdD(T, Xr, BI, CNS, K1);
            
            const Cp_Cv = Cp/Cv;
            const SOS = (1000 * Cp_Cv * (8.31451 * T / MolecularWeight) * (Z + Xr * dZdD)) ** 0.5;
            const Isoexp = (SOS * SOS * MolecularWeight) / (Z * T * 8.31451 * 1000);
            
            const calculationTime = performance.now() - startTime;

            resolve({
                molecularWeight: MolecularWeight,
                compressibility: Z,
                density: D,
                molarDensity: Xr * 1000, // mol/m^3 to mol/L
                speedOfSound: SOS,
                isentropicExponent: Isoexp,
                iterations: iterations,
                calculationTime: calculationTime
            });

        } catch (e) {
            reject(e);
        }
    });
}

function calculateZ(Dr: number, T: number, BI: number[], CNS: number[], K1: number): number {
    let BMIX = 0;
    for (let n = 0; n < 18; n++) {
        BMIX += BI[n] / (T ** AGA10_CONSTANTS.U[n]);
    }
    const K1_cubed = K1 ** 3;
    let X = 1.0 + BMIX * Dr;
    let Y = 0;
    for (let n = 12; n < 18; n++) {
        Y += (CNS[n] / (T ** AGA10_CONSTANTS.U[n]));
    }
    Y *= (Dr * K1_cubed);

    let W = 0;
    for (let n = 12; n < 58; n++) {
        const DrK1_cubed = Dr * K1_cubed;
        W += (CNS[n] / (T ** AGA10_CONSTANTS.U[n])) *
             (AGA10_CONSTANTS.B[n] - AGA10_CONSTANTS.C[n] * AGA10_CONSTANTS.K[n] * (DrK1_cubed ** AGA10_CONSTANTS.K[n])) *
             (DrK1_cubed ** AGA10_CONSTANTS.B[n]) * Math.exp(-AGA10_CONSTANTS.C[n] * (DrK1_cubed ** AGA10_CONSTANTS.K[n]));
    }
    return X - Y + W;
}

function solveForDensity(P_mpa: number, T_k: number, BI: number[], CNS: number[], K1: number): { Xr: number, iterations: number } {
    const RGAS = 8.31451e-3;
    let Xl = 0.000001;
    let Xu = 40.0;
    let Xr = 0;
    const maxIter = 1000;
    const tol = 0.5e-9;
    
    let Pl = Xl * RGAS * T_k * calculateZ(Xl, T_k, BI, CNS, K1) - P_mpa;
    let Pu = Xu * RGAS * T_k * calculateZ(Xu, T_k, BI, CNS, K1) - P_mpa;

    if (Pl * Pu >= 0) {
       // A proper implementation might try to find better bounds, but for now we throw
       throw new Error("Root not bracketed. Check input pressure/temperature or composition.");
    }
    
    for (let i = 0; i < maxIter; i++) {
        Xr = (Xl * Pu - Xu * Pl) / (Pu - Pl); // Secant method
        const Z_r = calculateZ(Xr, T_k, BI, CNS, K1);
        const Pr = Xr * RGAS * T_k * Z_r - P_mpa;
        
        if (Math.abs(Pr) < tol) {
            return { Xr, iterations: i + 1 };
        }
        
        if (Pl * Pr < 0) {
            Xu = Xr;
            Pu = Pr;
        } else {
            Xl = Xr;
            Pl = Pr;
        }
    }
    throw new Error("Density solver did not converge.");
}

function calculateHeatCapacities(T: number, Xr: number, BI: number[], CNS: number[], K1: number, MoleFrac: number[], MolecularWeight: number) {
    let CpIdeal = 0;
    for (let n = 0; n < 21; n++) {
        if (MoleFrac[n] > 0) {
            const co = AGA10_CONSTANTS.CO[n];
            const b = co[1], c = co[2], d = co[3]/T, e = co[4], f = co[5]/T;
            const g = co[6], h = co[7]/T, i = co[8], j = co[9]/T;

            const dh = d / Math.sinh(d);
            const fh = f / Math.cosh(f);
            const hh = h / Math.sinh(h);
            const jh = j / Math.cosh(j);

            CpIdeal += MoleFrac[n] * (b + c * dh*dh + e * fh*fh + g * hh*hh + i * jh*jh);
        }
    }
    CpIdeal *= (4.184 / MolecularWeight);

    let dBMIXdT = 0, d2BMIXdT2 = 0;
    for (let n = 0; n < 18; n++) {
        const Un = AGA10_CONSTANTS.U[n];
        dBMIXdT -= Un * BI[n] / (T ** (Un + 1));
        d2BMIXdT2 += Un * (Un + 1) * BI[n] / (T ** (Un + 2));
    }
    
    const dZdTr_terms = (Dr: number) => {
        let A10Y = 0, A10W = 0, A10Y2 = 0, A10W2 = 0;
        const DrK1c = Dr * (K1 ** 3);

        for (let n = 12; n < 18; n++) {
            const Un = AGA10_CONSTANTS.U[n];
            const term = CNS[n] / (T ** (Un + 1));
            A10Y += Un * term;
            A10Y2 += Un * (Un + 1) * term / T;
        }
        
        for (let n = 12; n < 58; n++) {
            const Un = AGA10_CONSTANTS.U[n];
            const Kn = AGA10_CONSTANTS.K[n];
            const Bn = AGA10_CONSTANTS.B[n];
            const Cn = AGA10_CONSTANTS.C[n];

            const common_term = (DrK1c ** Bn) * Math.exp(-Cn * (DrK1c ** Kn));
            const term1 = (Bn - Cn * Kn * (DrK1c ** Kn)) * common_term;
            
            const CNS_term = CNS[n] / (T ** (Un + 1));
            A10W += Un * CNS_term * term1;
            A10W2 += Un * (Un + 1) * CNS_term * term1 / T;
        }

        const dZdT = (Dr * dBMIXdT) + (DrK1c * A10Y) - A10W;
        const d2ZdT2 = (Dr * d2BMIXdT2) - (DrK1c * A10Y2) + A10W2;
        return {dZdT, d2ZdT2};
    };

    const OriginaldZdTr = dZdTr_terms(Xr);
    const dZdD = calculate_dZdD(T, Xr, BI, CNS, K1);
    
    const Z = calculateZ(Xr, T, BI, CNS, K1);
    
    let Cv_integral_sum = 0;
    const gauss_pts = [0.1488743389816312, 0.4333953941292472, 0.6794095682990244, 0.8650633666889845, 0.9739065285171717];
    const gauss_wts = [0.2955242247147529, 0.2692667193099963, 0.2190863625159820, 0.1494513491505806, 0.0666713443086881];

    for(let i=0; i<gauss_pts.length; ++i) {
        const D1 = Xr * (1 + gauss_pts[i]) / 2.0;
        const D2 = Xr * (1 - gauss_pts[i]) / 2.0;
        
        const {dZdT:dZdT1, d2ZdT2:d2ZdT2_1} = dZdTr_terms(D1);
        const {dZdT:dZdT2, d2ZdT2:d2ZdT2_2} = dZdTr_terms(D2);

        const Cv1_term = (T * d2ZdT2_1 + 2 * dZdT1) / D1;
        const Cv2_term = (T * d2ZdT2_2 + 2 * dZdT2) / D2;
        
        Cv_integral_sum += gauss_wts[i] * (Cv1_term + Cv2_term);
    }

    const Cv = CpIdeal - (8.31451 / MolecularWeight) * (1 + (T * Xr * 0.5 * Cv_integral_sum));
    const Cp = Cv + (8.31451 / MolecularWeight) * ((Z + T * OriginaldZdTr.dZdT) ** 2) / (Z + Xr * dZdD);
    
    return { Cp, Cv };
}

function calculate_dZdD(T: number, Xr: number, BI: number[], CNS: number[], K1: number) {
    let BMIX = 0;
    for (let n = 0; n < 18; n++) {
        BMIX += BI[n] / (T ** AGA10_CONSTANTS.U[n]);
    }
    const K1_cubed = K1 ** 3;
    let A10Y3 = 0, A10W3 = 0, A10W4 = 0, A10W5 = 0;

    for (let n = 12; n < 18; n++) {
        A10Y3 += CNS[n] / (T ** AGA10_CONSTANTS.U[n]);
    }
    
    for (let n = 12; n < 58; n++) {
        const DrK1c = Xr * K1_cubed;
        const Kn = AGA10_CONSTANTS.K[n];
        const Bn = AGA10_CONSTANTS.B[n];
        const Cn = AGA10_CONSTANTS.C[n];
        const term_exp = Math.exp(-Cn * (DrK1c ** Kn));
        const CNS_T_term = CNS[n] / (T ** AGA10_CONSTANTS.U[n]);
        
        A10W3 += CNS_T_term * (-Cn * Kn * Kn * (DrK1c ** (Kn - 1))) * (DrK1c ** Bn) * term_exp;
        A10W4 += CNS_T_term * (Bn - Cn * Kn * (DrK1c ** Kn)) * Bn * (DrK1c ** (Bn - 1)) * term_exp;
        A10W5 += CNS_T_term * (Bn - Cn * Kn * (DrK1c ** Kn)) * (DrK1c ** Bn) * (-Cn * Kn * (DrK1c ** (Kn - 1))) * term_exp;
    }

    return K1_cubed * ((BMIX / K1_cubed) - A10Y3 + A10W3 + A10W4 + A10W5);
}
