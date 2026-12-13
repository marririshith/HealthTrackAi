"""Run python -m ml.train_forest from the project root."""

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import LeaveOneOut, cross_val_predict

from .train_model import FEATURES, OUT, load, report


def main():
    data = load("Training.csv")
    x = data[FEATURES].to_numpy()
    y = data.prognosis.to_numpy()
    forest = RandomForestClassifier(n_estimators=200, random_state=42)
    scores = cross_val_predict(forest, x, y, cv=LeaveOneOut(), method="predict_proba")
    report("Random Forest leave-one-pattern-out", y, scores, np.unique(y))
    forest.fit(x, y)
    forest.symptom_order_ = tuple(FEATURES)
    path = OUT / "random_forest.pkl"
    joblib.dump(forest, path, compress=3)
    np.testing.assert_allclose(joblib.load(path).predict_proba(x), forest.predict_proba(x))


if __name__ == "__main__":
    main()
