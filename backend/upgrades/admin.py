from django.contrib import admin
from .models import PlayerUpgrade, TrainingItem, UserTrainingItem

for m in (TrainingItem, UserTrainingItem, PlayerUpgrade):
    admin.site.register(m)
