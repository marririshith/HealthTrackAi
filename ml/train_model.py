import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, f1_score, log_loss
from scipy.special import softmax
from sklearn.model_selection import LeaveOneOut
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "backend"
FEATURES = """itching skin_rash nodal_skin_eruptions continuous_sneezing shivering chills
joint_pain stomach_pain acidity vomiting fatigue weight_loss cough high_fever headache
nausea abdominal_pain chest_pain breathlessness yellowish_skin mild_fever sweating
runny_nose loss_of_appetite dizziness""".split()
# Exact source labels, including two trailing spaces.
LABELS = ["Fungal infection", "Allergy", "GERD", "Diabetes ", "Gastroenteritis",
          "Bronchial Asthma", "Hypertension ", "Migraine", "Malaria", "Dengue",
          "Typhoid", "Common Cold", "Pneumonia"]


def load(name):
    raw = pd.read_csv(ROOT / "dataset" / name)
    data = raw.loc[raw.prognosis.isin(LABELS), FEATURES + ["prognosis"]]
    missing = set(LABELS) - set(data.prognosis)
    if missing or not data[FEATURES].isin([0, 1]).all().all():
        raise ValueError(f"{name}: missing classes {missing!r} or invalid symptom values")
    if data.groupby(FEATURES).prognosis.nunique().max() > 1:
        raise ValueError("Conflicting labels for identical inputs")
    print(name, len(data), "rows,", len(data.drop_duplicates()), "distinct")
    return data.drop_duplicates().reset_index(drop=True)


def fit(x, y, config):
    c, weight = config
    return LogisticRegression(alpha=1 / c, class_weight=weight, max_iter=2000,
                              tol=1e-7, solver="lbfgs").fit(x, y)


def tune(x, y):
    # Spread each class over folds. Keep singletons in training only.
    folds = np.full(len(y), -1)
    rng = np.random.default_rng(42)
    for label in LABELS:
        ids = rng.permutation(np.flatnonzero(y == label))
        if len(ids) > 1:
            folds[ids] = (np.arange(len(ids)) + rng.integers(4)) % 4
    classes = np.unique(y)
    valid = folds >= 0
    best = (-1, -1)
    for c in (0.1, 1, 10, 100):
        for weight in (None, "balanced"):
            logits = np.zeros((len(y), len(classes)))
            for i in range(4):
                test = folds == i
                if test.any():
                    model = fit(x[~test], y[~test], (c, weight))
                    logits[test] = model.decision_function(x[test])
            pred = classes[logits.argmax(axis=1)]
            score = (f1_score(y[valid], pred[valid], average="macro", zero_division=0),
                     np.mean(y[valid] == pred[valid]))
            if score > best:
                best, config = score, (c, weight)
                best_logits = logits[valid]
    # Calibrate only on out-of-fold predictions. T=1 leaves scores unchanged.
    targets = np.searchsorted(classes, y[valid])
    temperatures = np.geomspace(0.1, 4, 81)

    def loss(t):
        probabilities = softmax(best_logits / t, axis=1)
        return -np.log(probabilities[np.arange(len(targets)), targets]).mean()

    return config, min([1.0, *temperatures], key=loss)


def calibrate(model, temperature):
    # Divide linear logits by T before softmax, preserving predict_proba and rank.
    model.coef_ /= temperature
    model.intercept_ /= temperature
    model.temperature_ = float(temperature)


def probability_metrics(title, y, probs, classes):
    truth = y[:, None] == classes
    loss = log_loss(y, probs, labels=classes)
    brier = np.square(probs - truth).sum(axis=1).mean()
    print(title, "mean top score", probs.max(axis=1).mean(),
          "log loss", loss, "Brier", brier)
    return loss, brier


def report(title, y, probs, classes):
    ranked = classes[np.argsort(-probs, axis=1)]
    pred = ranked[:, 0]
    print(title, "accuracy", np.mean(pred == y), "top 3",
          np.mean((ranked[:, :3] == y[:, None]).any(axis=1)))
    print(classification_report(y, pred, labels=LABELS, digits=4, zero_division=0))
    print("Rows actual, columns predicted, in report order")
    print(confusion_matrix(y, pred, labels=LABELS))


def main():
    train, test = load("Training.csv"), load("Testing.csv")
    print("Shared records:", len(test.merge(train)))
    x, y = train[FEATURES].to_numpy(), train.prognosis.to_numpy()
    if train.prognosis.value_counts().min() < 2:
        raise ValueError("Need at least two distinct patterns per class")
    classes = np.unique(y)
    probs = np.zeros((len(y), len(classes)))
    baseline = np.zeros_like(probs)
    # Each outer test pattern stays outside all tuning and fitting.
    for tr, val in LeaveOneOut().split(x):
        config, temperature = tune(x[tr], y[tr])
        m = fit(x[tr], y[tr], config)
        baseline[val] = m.predict_proba(x[val])
        calibrate(m, temperature)
        probs[val] = m.predict_proba(x[val])
    original = probability_metrics("Original", y, baseline, classes)
    calibrated = probability_metrics("Calibrated", y, probs, classes)
    if any(new > old for new, old in zip(calibrated, original)):
        raise ValueError("Calibration worsened held-out probability scores. Export stopped.")
    np.testing.assert_array_equal(baseline.argmax(axis=1), probs.argmax(axis=1))
    report("Nested leave-one-pattern-out", y, probs, classes)
    config, temperature = tune(x, y)
    print("Final C, class_weight:", config, "temperature", temperature)
    model = fit(x, y, config)
    calibrate(model, temperature)
    report("CSV replay only", test.prognosis.to_numpy(),
           model.predict_proba(test[FEATURES].to_numpy()), model.classes_)
    OUT.mkdir(exist_ok=True)
    joblib.dump(model, OUT / "model.pkl")
    (OUT / "symptoms.json").write_text(json.dumps(FEATURES, indent=2), encoding="utf8")
    restored = joblib.load(OUT / "model.pkl")
    checks = np.vstack([x, np.eye(len(FEATURES)), np.zeros(len(FEATURES)), np.ones(len(FEATURES))])
    scores = restored.predict_proba(checks)
    np.testing.assert_allclose(scores, model.predict_proba(checks))
    np.testing.assert_allclose(scores.sum(axis=1), 1)
    print("Empty input raw prediction:", restored.predict(checks[-2:-1]))
    print("Reload and probability checks passed")


if __name__ == "__main__":
    with threadpool_limits(limits=1):
        main()

